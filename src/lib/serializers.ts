import type { Category, InventoryLog, Order, OrderItem, Product, Warranty, WarrantyClaim } from "@prisma/client";
import type { CategoryDTO, InventoryLogDTO, OrderDTO, ProductDTO, WarrantyClaimDTO, WarrantyDTO } from "./types";

export function serializeCategory(cat: Category & { _count?: { products: number } }): CategoryDTO {
  return {
    id: cat.id,
    slug: cat.slug,
    name: cat.name,
    description: cat.description,
    sortOrder: cat.sortOrder,
    _count: cat._count,
  };
}

export function serializeProduct(
  product: Product & { category?: Category | null }
): ProductDTO {
  let parsedTags: string[] = [];
  try {
    const raw = JSON.parse(product.tags);
    if (Array.isArray(raw)) {
      parsedTags = raw.map(String);
    }
  } catch {
    parsedTags = product.tags ? [product.tags] : [];
  }

  return {
    id: product.id,
    sku: product.sku,
    slug: product.slug,
    model: product.model,
    name: product.name,
    brand: product.brand,
    cat: product.category?.slug || "other",
    categoryName: product.category?.name,
    categoryId: product.categoryId,
    price: product.price,
    oldPrice: product.oldPrice,
    discount: product.discount,
    stock: product.stock,
    soldCount: product.soldCount,
    totalStock: product.stock + product.soldCount,
    stars: product.stars,
    reviews: product.reviews,
    image: product.image,
    description: product.description,
    tags: parsedTags,
    isFlashSale: product.isFlashSale,
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    specs: {
      power: product.power,
      capacity: product.capacity,
      noise: product.noise,
      material: product.material,
      inverter: product.inverter,
      warrantyMonths: product.warrantyMonths,
    },
  };
}

export function serializeWarrantyClaim(
  claim: WarrantyClaim & {
    warranty?: Pick<Warranty, "serialNumber" | "warrantyCode" | "productName" | "customerName"> | null;
  }
): WarrantyClaimDTO {
  return {
    id: claim.id,
    claimCode: claim.claimCode,
    warrantyId: claim.warrantyId,
    customerPhone: claim.customerPhone,
    issueDesc: claim.issueDesc,
    status: claim.status,
    technicianNote: claim.technicianNote,
    createdAt: claim.createdAt.toISOString(),
    updatedAt: claim.updatedAt.toISOString(),
    warranty: claim.warranty
      ? {
          serialNumber: claim.warranty.serialNumber,
          warrantyCode: claim.warranty.warrantyCode,
          productName: claim.warranty.productName,
          customerName: claim.warranty.customerName,
        }
      : undefined,
  };
}

export function serializeWarranty(
  w: Warranty & { claims?: WarrantyClaim[] }
): WarrantyDTO {
  const now = Date.now();
  const diffMs = w.expiresAt.getTime() - now;
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  const computedStatus =
    w.status === "REPAIRING"
      ? "REPAIRING"
      : daysRemaining <= 0
      ? "EXPIRED"
      : "ACTIVE";

  return {
    id: w.id,
    serialNumber: w.serialNumber,
    warrantyCode: w.warrantyCode,
    orderId: w.orderId,
    productId: w.productId,
    productName: w.productName,
    productModel: w.productModel,
    customerName: w.customerName,
    customerPhone: w.customerPhone,
    activatedAt: w.activatedAt.toISOString(),
    expiresAt: w.expiresAt.toISOString(),
    durationMonths: w.durationMonths,
    status: computedStatus,
    daysRemaining,
    claims: w.claims ? w.claims.map((c) => serializeWarrantyClaim(c)) : undefined,
  };
}

export function serializeInventoryLog(log: InventoryLog): InventoryLogDTO {
  return {
    id: log.id,
    logCode: log.logCode,
    productId: log.productId,
    sku: log.sku,
    productName: log.productName,
    type: log.type,
    quantityChange: log.quantityChange,
    stockBefore: log.stockBefore,
    stockAfter: log.stockAfter,
    note: log.note,
    actorPhone: log.actorPhone,
    createdAt: log.createdAt.toISOString(),
  };
}

export function serializeOrder(
  order: Order & {
    items: OrderItem[];
    warranties?: (Warranty & { claims?: WarrantyClaim[] })[];
  }
): OrderDTO {
  return {
    id: order.id,
    orderCode: order.orderCode,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    shippingAddr: order.shippingAddr,
    city: order.city,
    district: order.district,
    note: order.note,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    subtotal: order.subtotal,
    shippingFee: order.shippingFee,
    totalAmount: order.totalAmount,
    vietqrRef: order.vietqrRef,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      productModel: item.productModel,
      productBrand: item.productBrand,
      productImage: item.productImage,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      warrantyMonths: item.warrantyMonths,
    })),
    warranties: order.warranties ? order.warranties.map((w) => serializeWarranty(w)) : undefined,
  };
}
