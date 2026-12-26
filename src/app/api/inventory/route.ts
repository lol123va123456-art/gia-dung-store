import crypto from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { requireAdminApi } from "@/src/lib/admin-auth";
import { serializeInventoryLog, serializeProduct } from "@/src/lib/serializers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const adminCheck = await requireAdminApi();
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().toLowerCase() || "";
    const status = searchParams.get("status")?.trim() || "all";

    const [allProducts, recentLogs] = await Promise.all([
      prisma.product.findMany({
        include: { category: true },
        orderBy: [{ stock: "asc" }, { id: "asc" }],
      }),
      prisma.inventoryLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
      }),
    ]);

    const serializedAll = allProducts.map(serializeProduct);
    const summary = {
      totalSkus: serializedAll.length,
      totalUnits: serializedAll.reduce((sum, p) => sum + p.stock, 0),
      lowStockCount: serializedAll.filter((p) => p.stock > 0 && p.stock <= 10).length,
      outOfStockCount: serializedAll.filter((p) => p.stock <= 0).length,
      inventoryValue: serializedAll.reduce((sum, p) => sum + p.price * p.stock, 0),
    };

    let filtered = serializedAll;
    if (q) {
      filtered = filtered.filter(
        (p) =>
          p.sku.toLowerCase().includes(q) ||
          p.model.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
      );
    }
    if (status === "out") {
      filtered = filtered.filter((p) => p.stock <= 0);
    } else if (status === "low") {
      filtered = filtered.filter((p) => p.stock > 0 && p.stock <= 10);
    } else if (status === "in") {
      filtered = filtered.filter((p) => p.stock > 10);
    }

    return NextResponse.json({
      success: true,
      summary,
      products: filtered,
      logs: recentLogs.map(serializeInventoryLog),
    });
  } catch (error) {
    console.error("[GET /api/inventory]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải dữ liệu kho hàng." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const adminCheck = await requireAdminApi();
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      productId?: number;
      sku?: string;
      type?: "IMPORT" | "EXPORT" | "ADJUST";
      quantity?: number;
      note?: string;
    };

    const actionType = ["IMPORT", "EXPORT", "ADJUST"].includes(String(body.type || "").toUpperCase())
      ? (String(body.type).toUpperCase() as "IMPORT" | "EXPORT" | "ADJUST")
      : "IMPORT";

    const qty = Math.floor(Number(body.quantity));
    if (!Number.isFinite(qty) || (actionType === "ADJUST" ? qty < 0 : qty <= 0)) {
      return NextResponse.json(
        { success: false, message: "Số lượng nhập/xuất kho không hợp lệ." },
        { status: 400 }
      );
    }

    const skuLookup = body.sku?.trim().toUpperCase();
    const productId = body.productId ? Number(body.productId) : undefined;

    if (!productId && !skuLookup) {
      return NextResponse.json(
        { success: false, message: "Vui lòng chọn sản phẩm hoặc nhập mã SKU cần cập nhật kho." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: productId ? { id: productId } : { sku: skuLookup },
        include: { category: true },
      });

      if (!product) {
        throw new Error("NOT_FOUND");
      }

      const stockBefore = product.stock;
      let stockAfter = stockBefore;
      let quantityChange = 0;

      if (actionType === "IMPORT") {
        stockAfter = stockBefore + qty;
        quantityChange = qty;
      } else if (actionType === "EXPORT") {
        if (stockBefore < qty) {
          throw new Error(`INSUFFICIENT_STOCK:${stockBefore}`);
        }
        stockAfter = stockBefore - qty;
        quantityChange = -qty;
      } else {
        stockAfter = qty;
        quantityChange = qty - stockBefore;
      }

      const updated = await tx.product.update({
        where: { id: product.id },
        data: { stock: stockAfter },
        include: { category: true },
      });

      const logCode = `KHO-${actionType.slice(0, 3)}-${crypto.randomInt(10000, 99999)}`;
      const log = await tx.inventoryLog.create({
        data: {
          logCode,
          productId: product.id,
          sku: product.sku,
          productName: product.name,
          type: actionType,
          quantityChange,
          stockBefore,
          stockAfter,
          note:
            body.note?.trim() ||
            (actionType === "IMPORT"
              ? `Nhập thêm ${qty} sản phẩm vào kho`
              : actionType === "EXPORT"
              ? `Xuất ${qty} sản phẩm khỏi kho`
              : `Kiểm kê điều chỉnh tồn kho từ ${stockBefore} -> ${stockAfter}`),
          actorPhone: adminCheck.user.phone,
        },
      });

      return { updated, log };
    });

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật kho cho mã ${result.updated.sku} (Tồn mới: ${result.updated.stock}).`,
      product: serializeProduct(result.updated),
      log: serializeInventoryLog(result.log),
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "NOT_FOUND") {
        return NextResponse.json(
          { success: false, message: "Không tìm thấy sản phẩm với mã SKU/ID đã chọn." },
          { status: 404 }
        );
      }
      if (error.message.startsWith("INSUFFICIENT_STOCK:")) {
        const cur = error.message.split(":")[1];
        return NextResponse.json(
          { success: false, message: `Số lượng xuất vượt quá tồn kho hiện tại (${cur}).` },
          { status: 400 }
        );
      }
    }
    console.error("[POST /api/inventory]", error);
    return NextResponse.json(
      { success: false, message: "Lỗi máy chủ khi cập nhật kho hàng." },
      { status: 500 }
    );
  }
}
