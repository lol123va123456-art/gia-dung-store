"use client";

import React from "react";
import Link from "next/link";
import { Calculator, Scale, ShoppingCart, Truck } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/src/lib/store";
import type { ProductDTO } from "@/src/lib/types";

interface ProductCardProps {
  product: ProductDTO;
  onOpenInstallment?: (product: ProductDTO) => void;
  onOpenDelivery?: (product: ProductDTO) => void;
}

export default function ProductCard({
  product,
  onOpenInstallment,
  onOpenDelivery,
}: ProductCardProps) {
  const { addToCart, toggleCompare, compareList } = useStore();
  const isCompared = compareList.some((x) => x.id === product.id);
  const outOfStock = product.stock <= 0;

  const handleAddToCart = () => {
    if (outOfStock) {
      toast.error("Sản phẩm tạm hết hàng.");
      return;
    }
    addToCart(product, 1, true);
    toast.success(`Đã thêm "${product.name}" vào giỏ hàng`);
  };

  const handleCompare = () => {
    const res = toggleCompare(product);
    if (res.message) {
      toast.warning(res.message);
    } else if (res.added) {
      toast.info(`Đã thêm ${product.model} vào bảng so sánh`);
    }
  };

  return (
    <div className="retail-card p-3 flex flex-col justify-between group relative">
      <div>
        <div className="flex items-center justify-between gap-1 mb-2">
          <span className="badge-official">{product.brand}</span>
          <span className="badge-installment">Trả góp 0%</span>
        </div>

        <Link
          href={`/sanpham/${product.id}`}
          className="relative aspect-square bg-[#f8fafc] rounded flex items-center justify-center p-3 mb-3 overflow-hidden block"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-300"
          />
          {product.discount > 0 && (
            <span className="badge-discount absolute bottom-2 left-2">-{product.discount}%</span>
          )}
          <span
            className={`absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded ${
              outOfStock
                ? "bg-slate-200 text-slate-600"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            {outOfStock ? "Hết hàng" : `Còn ${product.stock}`}
          </span>
        </Link>

        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mb-1">
          <span className="bg-rose-50 text-[#d70018] border border-rose-200 px-1.5 py-0.5 rounded font-mono font-bold">
            {product.sku}
          </span>
          <span className="bg-slate-100 px-1.5 py-0.5 rounded font-mono truncate">{product.model}</span>
        </div>

        <Link href={`/sanpham/${product.id}`}>
          <h3 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-[#d70018] transition min-h-[34px]">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center gap-1.5 mt-1.5 text-xs">
          <div className="flex text-amber-400 text-[11px]">
            {"★".repeat(Math.floor(product.stars))}
          </div>
          <span className="text-[11px] font-bold text-slate-700">{product.stars}</span>
          <span className="text-[10px] text-slate-400">({product.reviews})</span>
        </div>

        <div className="mt-2 pt-2 border-t border-slate-100 flex items-baseline gap-2">
          <span className="text-base font-black text-[#d70018]">
            {product.price.toLocaleString("vi-VN")}₫
          </span>
          {product.oldPrice > product.price && (
            <span className="text-xs text-slate-400 line-through">
              {product.oldPrice.toLocaleString("vi-VN")}₫
            </span>
          )}
        </div>

        {(onOpenInstallment || onOpenDelivery) && (
          <div className="grid grid-cols-2 gap-1.5 mt-3 pt-2 border-t border-dashed border-slate-200 text-[10px]">
            {onOpenInstallment && (
              <button
                type="button"
                onClick={() => onOpenInstallment(product)}
                className="py-1 px-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded border border-slate-200 flex items-center justify-center gap-1 transition"
              >
                <Calculator className="w-3 h-3 text-blue-600" />
                <span>Tính trả góp</span>
              </button>
            )}
            {onOpenDelivery && (
              <button
                type="button"
                onClick={() => onOpenDelivery(product)}
                className="py-1 px-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded border border-slate-200 flex items-center justify-center gap-1 transition"
              >
                <Truck className="w-3 h-3 text-emerald-600" />
                <span>Xem phí ship</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 space-y-1.5">
        <button
          type="button"
          disabled={outOfStock}
          onClick={handleAddToCart}
          className="w-full py-2 bg-[#d70018] hover:bg-[#b30014] disabled:bg-slate-300 text-white text-xs font-bold rounded transition flex items-center justify-center gap-1.5 shadow-xs"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>{outOfStock ? "Tạm hết hàng" : "Thêm vào giỏ"}</span>
        </button>

        <button
          type="button"
          onClick={handleCompare}
          className={`w-full py-1 text-[11px] font-semibold rounded border transition flex items-center justify-center gap-1 ${
            isCompared
              ? "bg-amber-100 border-amber-300 text-amber-900"
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Scale className="w-3 h-3" />
          <span>{isCompared ? "✓ Đang so sánh" : "So sánh thông số"}</span>
        </button>
      </div>
    </div>
  );
}
