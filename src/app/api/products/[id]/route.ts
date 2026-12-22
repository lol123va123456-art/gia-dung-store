import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { serializeProduct } from "@/src/lib/serializers";
import { requireAdminApi } from "@/src/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);

    const product = Number.isInteger(numericId) && numericId > 0
      ? await prisma.product.findUnique({
          where: { id: numericId },
          include: { category: true },
        })
      : await prisma.product.findFirst({
          where: {
            OR: [{ slug: id }, { model: id }],
          },
          include: { category: true },
        });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy sản phẩm." },
        { status: 404 }
      );
    }

    const related = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true,
      },
      include: { category: true },
      take: 4,
    });

    return NextResponse.json({
      success: true,
      product: serializeProduct(product),
      related: related.map(serializeProduct),
    });
  } catch (error) {
    console.error("[GET /api/products/[id]]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải chi tiết sản phẩm." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await requireAdminApi();
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ success: false, message: "ID sản phẩm không hợp lệ." }, { status: 400 });
    }

    const existing = await prisma.product.findUnique({ where: { id: numericId } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Không tìm thấy sản phẩm." }, { status: 404 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      name?: string;
      brand?: string;
      price?: number;
      oldPrice?: number;
      stock?: number;
      isFlashSale?: boolean;
      isActive?: boolean;
      warrantyMonths?: number;
      description?: string;
      power?: string;
      capacity?: string;
    };

    const nextPrice = body.price !== undefined ? Math.max(1000, Number(body.price)) : existing.price;
    const nextOldPrice =
      body.oldPrice !== undefined ? Math.max(nextPrice, Number(body.oldPrice)) : Math.max(nextPrice, existing.oldPrice);
    const nextDiscount =
      nextOldPrice > nextPrice
        ? Math.round(((nextOldPrice - nextPrice) / nextOldPrice) * 100)
        : 0;

    const updated = await prisma.product.update({
      where: { id: numericId },
      data: {
        ...(body.name ? { name: body.name.trim() } : {}),
        ...(body.brand ? { brand: body.brand.trim() } : {}),
        price: nextPrice,
        oldPrice: nextOldPrice,
        discount: nextDiscount,
        ...(body.stock !== undefined ? { stock: Math.max(0, Number(body.stock)) } : {}),
        ...(body.isFlashSale !== undefined ? { isFlashSale: Boolean(body.isFlashSale) } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        ...(body.warrantyMonths !== undefined
          ? { warrantyMonths: Math.max(6, Number(body.warrantyMonths)) }
          : {}),
        ...(body.description !== undefined ? { description: body.description.trim() } : {}),
        ...(body.power !== undefined ? { power: body.power.trim() } : {}),
        ...(body.capacity !== undefined ? { capacity: body.capacity.trim() } : {}),
      },
      include: { category: true },
    });

    return NextResponse.json({
      success: true,
      message: "Cập nhật sản phẩm thành công.",
      product: serializeProduct(updated),
    });
  } catch (error) {
    console.error("[PATCH /api/products/[id]]", error);
    return NextResponse.json(
      { success: false, message: "Không thể cập nhật sản phẩm." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await requireAdminApi();
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ success: false, message: "ID sản phẩm không hợp lệ." }, { status: 400 });
    }

    const relatedOrders = await prisma.orderItem.count({ where: { productId: numericId } });
    const relatedWarranties = await prisma.warranty.count({ where: { productId: numericId } });

    if (relatedOrders > 0 || relatedWarranties > 0) {
      await prisma.product.update({
        where: { id: numericId },
        data: { isActive: false },
      });
      return NextResponse.json({
        success: true,
        softDeleted: true,
        message: "Sản phẩm đã có đơn hàng/bảo hành nên hệ thống đã ẩn khỏi cửa hàng thay vì xóa cứng.",
      });
    }

    await prisma.product.delete({ where: { id: numericId } });
    return NextResponse.json({
      success: true,
      softDeleted: false,
      message: "Đã xóa sản phẩm khỏi cơ sở dữ liệu.",
    });
  } catch (error) {
    console.error("[DELETE /api/products/[id]]", error);
    return NextResponse.json(
      { success: false, message: "Không thể xóa sản phẩm." },
      { status: 500 }
    );
  }
}
