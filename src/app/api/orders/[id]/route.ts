import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { getServerSessionUser, requireAdminApi } from "@/src/lib/admin-auth";
import { normalizeVnPhone } from "@/src/lib/otp-auth";
import { serializeOrder } from "@/src/lib/serializers";
import { activateWarrantiesForOrder } from "@/src/lib/warranty-helpers";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const phoneParam = searchParams.get("phone");

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderCode: id.toUpperCase() }],
      },
      include: { items: true, warranties: true },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy đơn hàng." },
        { status: 404 }
      );
    }

    const user = await getServerSessionUser();
    const matchesPhone = phoneParam
      ? normalizeVnPhone(phoneParam) === order.customerPhone
      : false;
    const isOwner = user && (user.role === "admin" || user.phone === order.customerPhone);

    if (!isOwner && !matchesPhone) {
      return NextResponse.json(
        { success: false, message: "Bạn không có quyền xem thông tin đơn hàng này." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      order: serializeOrder(order),
    });
  } catch (error) {
    console.error("[GET /api/orders/[id]]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải chi tiết đơn hàng." },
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
    const body = (await request.json().catch(() => ({}))) as {
      orderStatus?: string;
      paymentStatus?: string;
    };

    const allowedOrderStatuses = ["PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"];
    const allowedPaymentStatuses = ["PENDING", "PAID", "FAILED"];

    const existing = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id.toUpperCase() }] },
      include: { items: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy đơn hàng." },
        { status: 404 }
      );
    }

    const nextOrderStatus =
      body.orderStatus && allowedOrderStatuses.includes(body.orderStatus)
        ? body.orderStatus
        : existing.orderStatus;

    const nextPaymentStatus =
      body.paymentStatus && allowedPaymentStatuses.includes(body.paymentStatus)
        ? body.paymentStatus
        : nextOrderStatus === "COMPLETED"
        ? "PAID"
        : existing.paymentStatus;

    const updated = await prisma.$transaction(async (tx) => {
      // Restore stock if order transitions to CANCELLED from a non-cancelled state
      if (nextOrderStatus === "CANCELLED" && existing.orderStatus !== "CANCELLED") {
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: item.quantity },
              soldCount: { decrement: item.quantity },
            },
          });
        }
      }

      await tx.order.update({
        where: { id: existing.id },
        data: {
          orderStatus: nextOrderStatus,
          paymentStatus: nextPaymentStatus,
        },
      });

      if (nextPaymentStatus === "PAID" || nextOrderStatus === "COMPLETED") {
        await activateWarrantiesForOrder(tx, existing.id);
      }

      return tx.order.findUniqueOrThrow({
        where: { id: existing.id },
        include: { items: true, warranties: true },
      });
    });

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật đơn ${updated.orderCode}.`,
      order: serializeOrder(updated),
    });
  } catch (error) {
    console.error("[PATCH /api/orders/[id]]", error);
    return NextResponse.json(
      { success: false, message: "Không thể cập nhật trạng thái đơn hàng." },
      { status: 500 }
    );
  }
}
