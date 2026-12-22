import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";

type TxClient = Prisma.TransactionClient;

function shortSuffix(model: string): string {
  const clean = model.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return clean.slice(0, 4) || "GD";
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  result.setMonth(result.getMonth() + months);
  return result;
}

/**
 * Tự động kích hoạt phiếu bảo hành điện tử (e-Warranty) cho từng sản phẩm trong đơn hàng
 * nếu đơn hàng chưa từng được cấp phiếu bảo hành.
 */
export async function activateWarrantiesForOrder(tx: TxClient, orderId: string) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      warranties: true,
    },
  });

  if (!order) return [];
  if (order.warranties.length > 0) return order.warranties;

  const created = [];
  const activatedAt = new Date();

  for (const item of order.items) {
    const unitCount = Math.max(1, item.quantity);
    const months = Math.max(6, item.warrantyMonths || 24);
    const expiresAt = addMonths(activatedAt, months);
    const modelTag = shortSuffix(item.productModel);

    for (let i = 0; i < unitCount; i++) {
      const randNum = crypto.randomInt(10000, 99999);
      const serialNumber = `SN-${randNum}-${modelTag}`;
      const warrantyCode = `BH-${crypto.randomInt(100000, 999999)}`;

      const record = await tx.warranty.create({
        data: {
          serialNumber,
          warrantyCode,
          orderId: order.id,
          productId: item.productId,
          userId: order.userId,
          productName: item.productName,
          productModel: item.productModel,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          activatedAt,
          expiresAt,
          durationMonths: months,
          status: "ACTIVE",
        },
      });
      created.push(record);
    }
  }

  return created;
}
