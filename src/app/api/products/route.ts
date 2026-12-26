import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { serializeProduct } from "@/src/lib/serializers";
import { requireAdminApi } from "@/src/lib/admin-auth";

export const dynamic = "force-dynamic";

function makeSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.trim() || "all";
    const brand = searchParams.get("brand")?.trim() || "all";
    const q = searchParams.get("q")?.trim().toLowerCase() || "";
    const priceRange = searchParams.get("priceRange")?.trim() || "all";
    const sort = searchParams.get("sort")?.trim() || "popular";
    const flashOnly = searchParams.get("flashSale") === "true";
    const includeInactive = searchParams.get("includeInactive") === "true";

    const allProducts = await prisma.product.findMany({
      where: includeInactive ? undefined : { isActive: true },
      include: { category: true },
      orderBy: { id: "asc" },
    });

    let serialized = allProducts.map(serializeProduct);

    if (category !== "all") {
      serialized = serialized.filter((p) => p.cat === category);
    }
    if (brand !== "all") {
      serialized = serialized.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
    }
    if (flashOnly) {
      serialized = serialized.filter((p) => p.isFlashSale);
    }
    if (q) {
      serialized = serialized.filter(
        (p) =>
          p.sku.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.model.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    if (priceRange === "under-1m") serialized = serialized.filter((p) => p.price < 1000000);
    else if (priceRange === "1m-3m")
      serialized = serialized.filter((p) => p.price >= 1000000 && p.price <= 3000000);
    else if (priceRange === "3m-7m")
      serialized = serialized.filter((p) => p.price > 3000000 && p.price <= 7000000);
    else if (priceRange === "over-7m") serialized = serialized.filter((p) => p.price > 7000000);

    if (sort === "price-asc") serialized.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") serialized.sort((a, b) => b.price - a.price);
    else if (sort === "reviews") serialized.sort((a, b) => b.reviews - a.reviews);
    else if (sort === "newest") serialized.sort((a, b) => b.id - a.id);
    else serialized.sort((a, b) => b.soldCount - a.soldCount);

    return NextResponse.json({
      success: true,
      total: serialized.length,
      products: serialized,
    });
  } catch (error) {
    console.error("[GET /api/products]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải danh sách sản phẩm." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const adminCheck = await requireAdminApi();
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      sku?: string;
      name?: string;
      model?: string;
      brand?: string;
      categorySlug?: string;
      price?: number;
      oldPrice?: number;
      stock?: number;
      image?: string;
      description?: string;
      power?: string;
      capacity?: string;
      noise?: string;
      material?: string;
      inverter?: boolean;
      warrantyMonths?: number;
      isFlashSale?: boolean;
      tags?: string[];
    };

    const name = body.name?.trim() || "";
    const model = body.model?.trim() || "";
    const brand = body.brand?.trim() || "";
    const price = Number(body.price);
    const oldPrice = Number(body.oldPrice || price);

    if (!name || !model || !brand || !Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Vui lòng nhập đầy đủ Tên, Mã Model, Hãng sản xuất và Giá bán hợp lệ.",
        },
        { status: 400 }
      );
    }

    const categorySlug = body.categorySlug?.trim() || "noichien";
    const category = await prisma.category.findUnique({ where: { slug: categorySlug } });
    if (!category) {
      return NextResponse.json(
        { success: false, message: "Danh mục sản phẩm không tồn tại." },
        { status: 400 }
      );
    }

    const existingModel = await prisma.product.findUnique({ where: { model } });
    if (existingModel) {
      return NextResponse.json(
        { success: false, message: `Mã model "${model}" đã tồn tại trong hệ thống.` },
        { status: 409 }
      );
    }

    const discount =
      oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;

    const baseSlug = makeSlug(name) || makeSlug(model);
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    const prefixMap: Record<string, string> = {
      noichien: "NC",
      robot: "RB",
      bep: "BP",
      loc: "LC",
      giat: "GS",
    };
    const catCode = prefixMap[categorySlug] || "SP";
    const rawSku = body.sku?.trim().toUpperCase();
    const sku = rawSku || `GDV-${catCode}-${Date.now().toString().slice(-4)}`;

    const existingSku = await prisma.product.findUnique({ where: { sku } });
    if (existingSku) {
      return NextResponse.json(
        { success: false, message: `Mã SKU "${sku}" đã tồn tại trong kho.` },
        { status: 409 }
      );
    }

    const initialStock = Math.max(0, Number(body.stock ?? 20));

    const created = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.create({
        data: {
          sku,
          slug: uniqueSlug,
          model,
          name,
          brand,
          price: Math.round(price),
          oldPrice: Math.round(oldPrice),
          discount,
          stock: initialStock,
          soldCount: 0,
          stars: 4.9,
          reviews: 1,
          image: body.image?.trim() || "/products/hd9252-90.jpg",
          description:
            body.description?.trim() ||
            `${name} chính hãng ${brand}, bảo hành điện tử ${Number(body.warrantyMonths || 24)} tháng toàn quốc.`,
          tags: JSON.stringify(body.tags?.length ? body.tags : ["Chính hãng", "Trả góp 0%"]),
          power: body.power?.trim() || "1200W",
          capacity: body.capacity?.trim() || "Tiêu chuẩn gia đình",
          noise: body.noise?.trim() || "55 dB",
          material: body.material?.trim() || "Vật liệu cao cấp an toàn",
          inverter: Boolean(body.inverter),
          warrantyMonths: Math.max(6, Number(body.warrantyMonths || 24)),
          isFlashSale: Boolean(body.isFlashSale),
          isFeatured: true,
          isActive: true,
          categoryId: category.id,
        },
        include: { category: true },
      });

      if (initialStock > 0) {
        await tx.inventoryLog.create({
          data: {
            logCode: `KHO-NEW-${Date.now().toString().slice(-6)}`,
            productId: prod.id,
            sku: prod.sku,
            productName: prod.name,
            type: "IMPORT",
            quantityChange: initialStock,
            stockBefore: 0,
            stockAfter: initialStock,
            note: "Nhập kho khi thêm sản phẩm mới",
            actorPhone: adminCheck.user.phone,
          },
        });
      }

      return prod;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Đã thêm sản phẩm mới vào cơ sở dữ liệu.",
        product: serializeProduct(created),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/products]", error);
    return NextResponse.json(
      { success: false, message: "Lỗi máy chủ khi thêm sản phẩm." },
      { status: 500 }
    );
  }
}
