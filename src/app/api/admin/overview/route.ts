import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { requireAdminApi } from "@/src/lib/admin-auth";
import { serializeOrder, serializeWarranty, serializeWarrantyClaim } from "@/src/lib/serializers";

export const dynamic = "force-dynamic";

export async function GET() {
  const adminCheck = await requireAdminApi();
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const [
      orders,
      warranties,
      claims,
      products,
      customerCount,
    ] = await Promise.all([
      prisma.order.findMany({
        include: { items: true, warranties: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.warranty.findMany({
        include: { claims: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.warrantyClaim.findMany({
        include: {
          warranty: {
            select: {
              serialNumber: true,
              warrantyCode: true,
              productName: true,
              customerName: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.product.findMany({
        where: { isActive: true },
      }),
      prisma.user.count(),
    ]);

    const totalRevenue = orders
      .filter((o) => o.orderStatus !== "CANCELLED")
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const paidRevenue = orders
      .filter((o) => o.paymentStatus === "PAID" && o.orderStatus !== "CANCELLED")
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const pendingOrders = orders.filter((o) => o.orderStatus === "PENDING").length;
    const shippingOrders = orders.filter((o) => o.orderStatus === "SHIPPING").length;
    const completedOrders = orders.filter((o) => o.orderStatus === "COMPLETED").length;

    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const lowStockProducts = products
      .filter((p) => p.stock <= 10)
      .map((p) => ({ id: p.id, name: p.name, model: p.model, stock: p.stock }));

    const activeWarranties = warranties.filter((w) => w.status === "ACTIVE").length;
    const repairingWarranties = warranties.filter((w) => w.status === "REPAIRING").length;
    const openClaims = claims.filter(
      (c) => c.status === "PENDING" || c.status === "IN_PROGRESS"
    ).length;

    return NextResponse.json({
      success: true,
      kpis: {
        totalRevenue,
        paidRevenue,
        totalOrders: orders.length,
        pendingOrders,
        shippingOrders,
        completedOrders,
        totalWarranties: warranties.length,
        activeWarranties,
        repairingWarranties,
        openClaims,
        totalProducts: products.length,
        totalStock,
        lowStockCount: lowStockProducts.length,
        customerCount,
      },
      lowStockProducts,
      recentOrders: orders.slice(0, 8).map(serializeOrder),
      recentWarranties: warranties.slice(0, 6).map(serializeWarranty),
      recentClaims: claims.slice(0, 6).map(serializeWarrantyClaim),
    });
  } catch (error) {
    console.error("[GET /api/admin/overview]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải thống kê quản trị." },
      { status: 500 }
    );
  }
}
