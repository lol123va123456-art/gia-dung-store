import crypto from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { getServerSessionUser } from "@/src/lib/admin-auth";
import { isValidVnPhone, normalizeVnPhone } from "@/src/lib/otp-auth";
import { serializeOrder } from "@/src/lib/serializers";
import { activateWarrantiesForOrder } from "@/src/lib/warranty-helpers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope")?.trim();
    const orderCode = searchParams.get("orderCode")?.trim().toUpperCase();
    const phoneParam = searchParams.get("phone")?.trim();

    const user = await getServerSessionUser();

    if (scope === "admin") {
      if (!user || user.role !== "admin") {
        return NextResponse.json(
          { success: false, message: "Bạn cần đăng nhập tài khoản Quản trị viên." },
          { status: user ? 403 : 401 }
        );
      }

      const orders = await prisma.order.findMany({
        include: { items: true, warranties: true },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({
        success: true,
        orders: orders.map(serializeOrder),
      });
    }

    if (orderCode && phoneParam) {
      const cleanPhone = normalizeVnPhone(phoneParam);
      const order = await prisma.order.findFirst({
        where: {
          orderCode,
          customerPhone: cleanPhone,
        },
        include: { items: true, warranties: true },
      });

      return NextResponse.json({
        success: true,
        orders: order ? [serializeOrder(order)] : [],
      });
    }

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Vui lòng đăng nhập để xem lịch sử đơn hàng." },
        { status: 401 }
      );
    }

    const orders = await prisma.order.findMany({
      where: { customerPhone: user.phone },
      include: { items: true, warranties: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      orders: orders.map(serializeOrder),
    });
  } catch (error) {
    console.error("[GET /api/orders]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải danh sách đơn hàng." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      shippingAddr?: string;
      city?: string;
      district?: string;
      note?: string;
      paymentMethod?: string;
      markPaid?: boolean;
      items?: Array<{ productId: number; quantity: number }>;
    };

    const sessionUser = await getServerSessionUser();
    const customerName = (body.customerName || sessionUser?.name || "").trim();
    const rawPhone = body.customerPhone || sessionUser?.phone || "";
    const customerPhone = normalizeVnPhone(rawPhone);
    const shippingAddr = (body.shippingAddr || "").trim();
    const city = (body.city || "TP. Hồ Chí Minh").trim();
    const district = (body.district || "Quận 1").trim();
    const note = body.note?.trim() || "";
    const paymentMethod = ["VIETQR", "COD", "INSTALLMENT"].includes(
      String(body.paymentMethod || "").toUpperCase()
    )
      ? String(body.paymentMethod).toUpperCase()
      : "VIETQR";
    const markPaid = Boolean(body.markPaid);

    if (customerName.length < 2) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập họ tên người nhận hàng." },
        { status: 400 }
      );
    }

    if (!isValidVnPhone(customerPhone)) {
      return NextResponse.json(
        { success: false, message: "Số điện thoại nhận hàng không đúng định dạng Việt Nam." },
        { status: 400 }
      );
    }

    if (shippingAddr.length < 5) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập địa chỉ giao hàng chi tiết." },
        { status: 400 }
      );
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      return NextResponse.json(
        { success: false, message: "Giỏ hàng trống, không thể tạo đơn hàng." },
        { status: 400 }
      );
    }

    // Aggregate quantities per productId
    const qtyMap = new Map<number, number>();
    for (const entry of rawItems) {
      const pid = Number(entry.productId);
      const qty = Math.max(1, Math.floor(Number(entry.quantity || 1)));
      if (!Number.isInteger(pid) || pid <= 0) {
        return NextResponse.json(
          { success: false, message: "Mã sản phẩm trong giỏ hàng không hợp lệ." },
          { status: 400 }
        );
      }
      qtyMap.set(pid, (qtyMap.get(pid) || 0) + qty);
    }

    const result = await prisma.$transaction(async (tx) => {
      const productIds = Array.from(qtyMap.keys());
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds }, isActive: true },
      });

      if (dbProducts.length !== productIds.length) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      let subtotal = 0;
      const orderItemsCreate = [];

      for (const product of dbProducts) {
        const requestedQty = qtyMap.get(product.id) || 0;
        if (product.stock < requestedQty) {
          throw new Error(`OUT_OF_STOCK:${product.name}:${product.stock}`);
        }

        subtotal += product.price * requestedQty;
        orderItemsCreate.push({
          productId: product.id,
          productName: product.name,
          productModel: product.model,
          productBrand: product.brand,
          productImage: product.image,
          unitPrice: product.price,
          quantity: requestedQty,
          warrantyMonths: product.warrantyMonths,
        });

        await tx.product.update({
          where: { id: product.id },
          data: {
            stock: { decrement: requestedQty },
            soldCount: { increment: requestedQty },
          },
        });

        await tx.inventoryLog.create({
          data: {
            logCode: `KHO-ORD-${crypto.randomInt(1000, 9999)}-${product.id}`,
            productId: product.id,
            sku: product.sku,
            productName: product.name,
            type: "ORDER",
            quantityChange: -requestedQty,
            stockBefore: product.stock,
            stockAfter: product.stock - requestedQty,
            note: `Xuất kho theo đơn hàng của khách ${customerPhone}`,
            actorPhone: customerPhone,
          },
        });
      }

      const shippingFee = subtotal >= 500000 || district.includes("Quận 1") ? 0 : 25000;
      const totalAmount = subtotal + shippingFee;
      const suffix = crypto.randomInt(1000, 9999);
      const orderCode = `GD-${suffix}${Date.now().toString().slice(-2)}`;
      const vietqrRef = `GDSTORE${suffix}`;

      const userRecord = await tx.user.upsert({
        where: { phone: customerPhone },
        update: {
          address: `${shippingAddr}, ${district}, ${city}`,
        },
        create: {
          phone: customerPhone,
          name: customerName,
          role: "customer",
          address: `${shippingAddr}, ${district}, ${city}`,
        },
      });

      const isPaidNow = paymentMethod === "VIETQR" && markPaid;

      const createdOrder = await tx.order.create({
        data: {
          orderCode,
          userId: userRecord.id,
          customerName,
          customerPhone,
          customerEmail: body.customerEmail?.trim() || null,
          shippingAddr,
          city,
          district,
          note: note || null,
          paymentMethod,
          paymentStatus: isPaidNow ? "PAID" : "PENDING",
          orderStatus: isPaidNow ? "CONFIRMED" : "PENDING",
          subtotal,
          shippingFee,
          totalAmount,
          vietqrRef,
          items: {
            create: orderItemsCreate,
          },
        },
      });

      if (isPaidNow) {
        await activateWarrantiesForOrder(tx, createdOrder.id);
      }

      const fullOrder = await tx.order.findUniqueOrThrow({
        where: { id: createdOrder.id },
        include: { items: true, warranties: true },
      });

      return fullOrder;
    });

    return NextResponse.json(
      {
        success: true,
        message:
          result.paymentStatus === "PAID"
            ? "Đặt hàng & thanh toán thành công! Mã bảo hành điện tử đã được kích hoạt."
            : "Đặt hàng thành công! Đơn hàng đang chờ xác nhận.",
        order: serializeOrder(result),
      },
      { status: 201 }
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "PRODUCT_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Một số sản phẩm trong giỏ hàng không còn tồn tại." },
        { status: 400 }
      );
    }
    if (msg.startsWith("OUT_OF_STOCK:")) {
      const [, name, stock] = msg.split(":");
      return NextResponse.json(
        {
          success: false,
          message: `Sản phẩm "${name}" chỉ còn ${stock} chiếc trong kho.`,
        },
        { status: 409 }
      );
    }
    console.error("[POST /api/orders]", error);
    return NextResponse.json(
      { success: false, message: "Lỗi máy chủ khi tạo đơn hàng." },
      { status: 500 }
    );
  }
}
