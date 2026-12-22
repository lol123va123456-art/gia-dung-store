import crypto from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { getServerSessionUser, requireAdminApi } from "@/src/lib/admin-auth";
import { isValidVnPhone, normalizeVnPhone } from "@/src/lib/otp-auth";
import { serializeWarranty } from "@/src/lib/serializers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const scope = searchParams.get("scope")?.trim();
    const mine = searchParams.get("mine") === "1";

    const user = await getServerSessionUser();

    if (scope === "admin") {
      if (!user || user.role !== "admin") {
        return NextResponse.json(
          { success: false, message: "Bạn cần quyền Quản trị viên để xem danh sách bảo hành." },
          { status: user ? 403 : 401 }
        );
      }

      const list = await prisma.warranty.findMany({
        include: {
          claims: {
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({
        success: true,
        warranties: list.map(serializeWarranty),
      });
    }

    if (mine) {
      if (!user) {
        return NextResponse.json(
          { success: false, message: "Vui lòng đăng nhập để xem thiết bị bảo hành của bạn." },
          { status: 401 }
        );
      }

      const list = await prisma.warranty.findMany({
        where: { customerPhone: user.phone },
        include: {
          claims: {
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({
        success: true,
        warranties: list.map(serializeWarranty),
      });
    }

    if (!q) {
      return NextResponse.json({
        success: true,
        warranties: [],
      });
    }

    const cleanPhone = normalizeVnPhone(q);
    const upperCode = q.toUpperCase();

    const warranties = await prisma.warranty.findMany({
      where: {
        OR: [
          { serialNumber: upperCode },
          { warrantyCode: upperCode },
          ...(cleanPhone.length >= 9 ? [{ customerPhone: cleanPhone }] : []),
        ],
      },
      include: {
        claims: {
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      warranties: warranties.map(serializeWarranty),
    });
  } catch (error) {
    console.error("[GET /api/warranties]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tra cứu thông tin bảo hành." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const adminCheck = await requireAdminApi();
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      serialNumber?: string;
      productId?: number;
      customerName?: string;
      customerPhone?: string;
      durationMonths?: number;
    };

    const productId = Number(body.productId);
    const customerName = (body.customerName || "").trim();
    const customerPhone = normalizeVnPhone(body.customerPhone || "");

    if (!Number.isInteger(productId) || productId <= 0 || customerName.length < 2) {
      return NextResponse.json(
        { success: false, message: "Vui lòng chọn sản phẩm và nhập tên khách hàng." },
        { status: 400 }
      );
    }

    if (!isValidVnPhone(customerPhone)) {
      return NextResponse.json(
        { success: false, message: "Số điện thoại khách hàng không hợp lệ." },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json(
        { success: false, message: "Sản phẩm không tồn tại." },
        { status: 404 }
      );
    }

    const durationMonths = Math.max(6, Number(body.durationMonths || product.warrantyMonths || 24));
    const serialNumber =
      body.serialNumber?.trim().toUpperCase() ||
      `SN-${crypto.randomInt(10000, 99999)}-${product.model.slice(0, 4).toUpperCase()}`;

    const existing = await prisma.warranty.findUnique({ where: { serialNumber } });
    if (existing) {
      return NextResponse.json(
        { success: false, message: `Mã Serial "${serialNumber}" đã được kích hoạt trước đó.` },
        { status: 409 }
      );
    }

    const activatedAt = new Date();
    const expiresAt = new Date(activatedAt.getTime());
    expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

    const userRecord = await prisma.user.findUnique({ where: { phone: customerPhone } });

    const created = await prisma.warranty.create({
      data: {
        serialNumber,
        warrantyCode: `BH-${crypto.randomInt(100000, 999999)}`,
        productId: product.id,
        userId: userRecord?.id || null,
        productName: product.name,
        productModel: product.model,
        customerName,
        customerPhone,
        activatedAt,
        expiresAt,
        durationMonths,
        status: "ACTIVE",
      },
      include: { claims: true },
    });

    return NextResponse.json(
      {
        success: true,
        message: `Đã kích hoạt bảo hành ${created.serialNumber} thành công.`,
        warranty: serializeWarranty(created),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/warranties]", error);
    return NextResponse.json(
      { success: false, message: "Không thể kích hoạt bảo hành." },
      { status: 500 }
    );
  }
}
