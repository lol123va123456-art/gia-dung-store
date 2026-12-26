"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";
import ProductCard from "@/src/components/ProductCard";
import {
  CompareModal,
  DeliveryModal,
  InstallmentModal,
} from "@/src/components/ProductUtilitiesModals";
import { useStore } from "@/src/lib/store";
import type { ProductDTO } from "@/src/lib/types";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { addToCart, toggleCompare, compareList } = useStore();

  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [related, setRelated] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [showInstallment, setShowInstallment] = useState(false);
  const [showDelivery, setShowDelivery] = useState(false);

  useEffect(() => {
    if (!params?.id) return;
    let active = true;
    fetch(`/api/products/${encodeURIComponent(params.id)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.success && data.product) {
          setProduct(data.product);
          setRelated(Array.isArray(data.related) ? data.related : []);
        } else {
          setProduct(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params?.id]);

  const isCompared = product ? compareList.some((x) => x.id === product.id) : false;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8]">
      <Header onOpenCompare={() => setIsCompareOpen(true)} />

      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1 space-y-6">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#d70018]">
            Trang chủ
          </Link>
          <span>/</span>
          <Link href="/sanpham" className="hover:text-[#d70018]">
            Sản phẩm
          </Link>
          {product && (
            <>
              <span>/</span>
              <span className="text-slate-800 font-semibold truncate">{product.name}</span>
            </>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-lg border border-slate-200 p-16 flex flex-col items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#d70018]" />
            <span>Đang tải thông số kỹ thuật sản phẩm...</span>
          </div>
        ) : !product ? (
          <div className="bg-white rounded-lg border border-slate-200 p-12 text-center space-y-3">
            <h1 className="text-lg font-bold text-slate-900">Không tìm thấy sản phẩm</h1>
            <Link
              href="/sanpham"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#d70018] text-white text-xs font-bold rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại danh mục
            </Link>
          </div>
        ) : (
          <>
            {/* Main Detail Card */}
            <div className="bg-white rounded-lg border border-slate-200 p-5 sm:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Image */}
              <div className="lg:col-span-5">
                <div className="relative aspect-square bg-[#f8fafc] rounded-lg border border-slate-200 flex items-center justify-center p-6 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.image}
                    alt={product.name}
                    className="max-h-full max-w-full object-contain"
                  />
                  {product.discount > 0 && (
                    <span className="badge-discount absolute top-3 left-3 text-sm px-2.5 py-1">
                      -{product.discount}%
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Info & Actions */}
              <div className="lg:col-span-7 space-y-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
                    <span className="badge-official">{product.brand}</span>
                    <span className="bg-rose-50 text-[#d70018] border border-rose-200 px-2 py-0.5 rounded font-mono text-[11px] font-bold">
                      Mã SP: {product.sku}
                    </span>
                    <span className="bg-slate-100 px-2 py-0.5 rounded font-mono text-[11px] text-slate-700">
                      Model: {product.model}
                    </span>
                    <span className="text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[11px]">
                      {product.stock > 0 ? `Còn ${product.stock} máy tại kho` : "Tạm hết hàng"}
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                    {product.name}
                  </h1>

                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                    <span className="text-amber-500 font-bold">
                      ★ {product.stars} ({product.reviews} đánh giá)
                    </span>
                    <span>·</span>
                    <span>Đã bán {product.soldCount} sản phẩm</span>
                  </div>
                </div>

                {/* Price Box */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl sm:text-3xl font-black text-[#d70018]">
                    {product.price.toLocaleString("vi-VN")}₫
                  </span>
                  {product.oldPrice > product.price && (
                    <>
                      <span className="text-sm text-slate-400 line-through">
                        {product.oldPrice.toLocaleString("vi-VN")}₫
                      </span>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                        Tiết kiệm {(product.oldPrice - product.price).toLocaleString("vi-VN")}₫
                      </span>
                    </>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {product.description}
                </p>

                {/* Quantity & Buy Actions */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-bold text-slate-700">Số lượng:</span>
                    <div className="flex items-center border border-slate-300 rounded bg-white">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="px-3 py-1.5 font-bold hover:bg-slate-100"
                      >
                        -
                      </button>
                      <span className="px-4 py-1.5 font-bold">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                        className="px-3 py-1.5 font-bold hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => {
                        addToCart(product, quantity, false);
                        router.push("/thanhtoan");
                      }}
                      className="py-3 bg-[#d70018] hover:bg-[#b30014] disabled:bg-slate-300 text-white font-bold text-xs sm:text-sm rounded-lg transition shadow-xs"
                    >
                      MUA NGAY (THANH TOÁN VIETQR / COD)
                    </button>

                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => {
                        addToCart(product, quantity, true);
                        toast.success(`Đã thêm ${quantity} sản phẩm vào giỏ hàng`);
                      }}
                      className="py-3 bg-white hover:bg-rose-50 text-[#d70018] border-2 border-[#d70018] font-bold text-xs sm:text-sm rounded-lg transition flex items-center justify-center gap-2"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>THÊM VÀO GIỎ HÀNG</span>
                    </button>
                  </div>

                  {/* Utilities row */}
                  <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => setShowInstallment(true)}
                      className="py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Trả góp 0%</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowDelivery(true)}
                      className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Phí vận chuyển</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleCompare(product);
                        if (res.message) toast.warning(res.message);
                      }}
                      className={`py-2 px-3 rounded font-bold border flex items-center justify-center gap-1.5 transition ${
                        isCompared
                          ? "bg-amber-100 border-amber-300 text-amber-900"
                          : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>{isCompared ? "Đang so sánh" : "So sánh"}</span>
                    </button>
                  </div>
                </div>

                {/* Guarantees */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200 text-[11px] text-slate-600">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Bảo hành điện tử {product.specs.warrantyMonths} tháng chính hãng</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>1 đổi 1 trong 30 ngày nếu lỗi NSX</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#d70018] shrink-0" />
                    <span>Miễn phí giao hàng đơn từ 500.000₫</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Technical Specifications Table */}
            <div className="bg-white rounded-lg border border-slate-200 p-5 sm:p-6 shadow-xs">
              <h2 className="font-bold text-sm text-slate-900 mb-4 border-b border-slate-100 pb-2">
                Thông số kỹ thuật chi tiết — {product.name}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 text-xs">
                <div className="flex justify-between py-2.5 border-b border-slate-100">
                  <span className="text-slate-500">Thương hiệu</span>
                  <span className="font-bold text-slate-900">{product.brand}</span>
                </div>
                <div className="flex justify-between py-2.5 border-b border-slate-100">
                  <span className="text-slate-500">Mã sản phẩm (Model)</span>
                  <span className="font-mono font-bold text-slate-900">{product.model}</span>
                </div>
                <div className="flex justify-between py-2.5 border-b border-slate-100">
                  <span className="text-slate-500">Công suất tiêu thụ</span>
                  <span className="font-bold text-blue-700">{product.specs.power}</span>
                </div>
                <div className="flex justify-between py-2.5 border-b border-slate-100">
                  <span className="text-slate-500">Dung tích / Phạm vi</span>
                  <span className="font-bold text-slate-900">{product.specs.capacity}</span>
                </div>
                <div className="flex justify-between py-2.5 border-b border-slate-100">
                  <span className="text-slate-500">Độ ồn hoạt động</span>
                  <span className="font-bold text-slate-900">{product.specs.noise}</span>
                </div>
                <div className="flex justify-between py-2.5 border-b border-slate-100">
                  <span className="text-slate-500">Chất liệu chính</span>
                  <span className="font-bold text-slate-900">{product.specs.material}</span>
                </div>
                <div className="flex justify-between py-2.5 border-b border-slate-100">
                  <span className="text-slate-500">Công nghệ Inverter</span>
                  <span className="font-bold text-emerald-700">
                    {product.specs.inverter ? "Có (Tiết kiệm điện)" : "Tiêu chuẩn"}
                  </span>
                </div>
                <div className="flex justify-between py-2.5 border-b border-slate-100">
                  <span className="text-slate-500">Thời hạn bảo hành điện tử</span>
                  <span className="font-bold text-[#d70018]">
                    {product.specs.warrantyMonths} tháng chính hãng
                  </span>
                </div>
              </div>
            </div>

            {/* Related Products */}
            {related.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-bold text-sm text-slate-900">Sản phẩm cùng danh mục</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {related.map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />

      <CompareModal open={isCompareOpen} onClose={() => setIsCompareOpen(false)} />
      <InstallmentModal
        product={showInstallment ? product : null}
        onClose={() => setShowInstallment(false)}
      />
      <DeliveryModal
        product={showDelivery ? product : null}
        onClose={() => setShowDelivery(false)}
      />
    </div>
  );
}
