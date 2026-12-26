export interface ProductSpec {
  power: string;
  capacity: string;
  noise: string;
  material: string;
  inverter: boolean;
  warrantyMonths: number;
}

export interface CategoryDTO {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  sortOrder: number;
  _count?: {
    products: number;
  };
}

export interface ProductDTO {
  id: number;
  sku: string;
  slug: string;
  model: string;
  name: string;
  brand: string;
  cat: string; // category slug for easy UI filtering
  categoryName?: string;
  categoryId: string;
  price: number;
  oldPrice: number;
  discount: number;
  stock: number;
  soldCount: number;
  totalStock: number;
  stars: number;
  reviews: number;
  image: string;
  description: string;
  tags: string[];
  isFlashSale: boolean;
  isFeatured: boolean;
  isActive: boolean;
  specs: ProductSpec;
}

export interface CartItem extends ProductDTO {
  quantity: number;
}

export interface OrderItemDTO {
  id: string;
  productId: number;
  productName: string;
  productModel: string;
  productBrand: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
  warrantyMonths: number;
}

export interface WarrantyClaimDTO {
  id: string;
  claimCode: string;
  warrantyId: string;
  customerPhone: string;
  issueDesc: string;
  status: string;
  technicianNote?: string | null;
  createdAt: string;
  updatedAt: string;
  warranty?: {
    serialNumber: string;
    warrantyCode: string;
    productName: string;
    customerName: string;
  };
}

export interface InventoryLogDTO {
  id: string;
  logCode: string;
  productId: number;
  sku: string;
  productName: string;
  type: string;
  quantityChange: number;
  stockBefore: number;
  stockAfter: number;
  note?: string | null;
  actorPhone?: string | null;
  createdAt: string;
}

export interface WarrantyDTO {
  id: string;
  serialNumber: string;
  warrantyCode: string;
  orderId?: string | null;
  productId: number;
  productName: string;
  productModel: string;
  customerName: string;
  customerPhone: string;
  activatedAt: string;
  expiresAt: string;
  durationMonths: number;
  status: string;
  daysRemaining: number;
  claims?: WarrantyClaimDTO[];
}

export interface OrderDTO {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  shippingAddr: string;
  city: string;
  district: string;
  note?: string | null;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  vietqrRef: string;
  createdAt: string;
  items: OrderItemDTO[];
  warranties?: WarrantyDTO[];
}

export interface SessionUser {
  phone: string;
  name: string;
  role: "customer" | "admin";
  verifiedAt: string;
}
