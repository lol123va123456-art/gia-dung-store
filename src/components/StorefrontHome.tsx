"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Flame,
  Loader2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Header from "./Header";
import Footer from "./Footer";
import ProductCard from "./ProductCard";
import { CompareModal, DeliveryModal, InstallmentModal } from "./ProductUtilitiesModals";
import { useStore } from "@/src/lib/store";
import type { ProductDTO, WarrantyDTO } from "@/src/lib/types";

interface StorefrontHomeProps {
  initialProducts: ProductDTO[];
}

export default function StorefrontHome({ initialProducts }: StorefrontHomeProps) {
  const { addToCart } = useStore();

  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [sortBy, setSortBy] = useState("popular");

  // Modals
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [installmentProduct, setInstallmentProduct] = useState<ProductDTO | null>(null);
  const [deliveryProduct, setDeliveryProduct] = useState<ProductDTO | null>(null);

  // Real e-Warranty quick modal
  const [isWarrantyOpen, setIsWarrantyOpen] = useState(false);
  const [warrantyQuery, setWarrantyQuery] = useState("SN-88921-T9");
  const [warrantyLoading, setWarrantyLoading] = useState(false);
  const [warrantyResults, setWarrantyResults] = useState<WarrantyDTO[]>([]);

  // Countdown timer for Flash Sale
  const [countdown, setCountdown] = useState({ hours: 4, minutes: 28, seconds: 45 });
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const lookupWarranty = async (target: string) => {
    const clean = target.trim();
    if (!clean) return;
    setWarrantyLoading(true);
    try {
      const res = await fetch(`/api/warranties?q=${encodeURIComponent(clean)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data.warranties)) {
        setWarrantyResults(data.warranties);
      }
    } catch {
      toast.error("Không thể tra cứu bảo hành lúc này.");
    } finally {
      setWarrantyLoading(false);
    }
  };

  const openQuickWarranty = () => {
    setIsWarrantyOpen(true);
    if (warrantyResults.length === 0) {
      void lookupWarranty("SN-88921-T9");
    }
  };

  const flashSaleProducts = useMemo(() => {
    const flagged = initialProducts.filter((p) => p.isFlashSale);
    return (flagged.length > 0 ? flagged : initialProducts).slice(0, 4);
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    return initialProducts
      .filter((p) => {
        const matchCat = activeCategory === "all" || p.cat === activeCategory;
        const matchBrand =
          selectedBrand === "all" || p.brand.toLowerCase() === selectedBrand.toLowerCase();
        const q = searchQuery.toLowerCase().trim();
        const matchSearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.model.toLowerCase().includes(q);

        let matchPrice = true;
        if (priceRange === "under-1m") matchPrice = p.price < 1000000;
        else if (priceRange === "1m-3m") matchPrice = p.price >= 1000000 && p.price <= 3000000;
        else if (priceRange === "3m-7m") matchPrice = p.price > 3000000 && p.price <= 7000000;
        else if (priceRange === "over-7m") matchPrice = p.price > 7000000;

        return matchCat && matchBrand && matchSearch && matchPrice;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;
        if (sortBy === "reviews") return b.reviews - a.reviews;
        return b.soldCount - a.soldCount;
      });
  }, [initialProducts, activeCategory, selectedBrand, priceRange, searchQuery, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8]">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onCategorySelect={setActiveCategory}
        onOpenCompare={() => setIsCompareOpen(true)}
      />

      {/* HERO SECTION & PROMO TILES */}
      <section className="max-w-7xl w-full mx-auto px-4 pt-4 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-lg p-6 sm:p-8 flex flex-col justify-between shadow-sm relative overflow-hidden">
            <div className="space-y-3 z-10 max-w-lg">
              <div className="inline-block bg-[#d70018] text-white text-[11px] font-extrabold px-2.5 py-1 rounded">
                CHÍNH HÃNG 100% · BẢO HÀNH 24 THÁNG TẬN NHÀ
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                Tuần Lễ Gia Dụng Thông Minh <br />
                <span className="text-amber-400">Trợ Giá Lên Đến 45%</span>
              </h1>
              <p className="text-slate-300 text-xs leading-relaxed">
                Đồng hành cùng căn bếp hiện đại: Nồi chiên không dầu Philips, Robot Ecovacs T9, Bếp từ IH cao cấp. Thanh toán VietQR tự động kích hoạt bảo hành điện tử e-Warranty.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById("flash-sale-section")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold px-5 py-2.5 rounded transition shadow-sm"
                >
                  Xem sản phẩm giảm sốc →
                </button>
                <button
                  type="button"
                  onClick={openQuickWarranty}
                  className="bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded transition"
                >
                  Kiểm tra bảo hành nhanh
                </button>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-6 pt-6 border-t border-slate-700/60 mt-6 z-10 text-[11px] text-slate-300">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Miễn phí giao hàng đơn từ 500.000₫
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 1 đổi 1 trong 30 ngày nếu lỗi NSX
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Lưu trữ bảo hành vĩnh viễn theo SĐT
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-white p-4 rounded-lg border border-slate-200 flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-bold text-[#d70018] uppercase">Ưu đãi độc quyền</span>
                <h4 className="text-xs font-bold text-slate-900 mt-0.5">Thu cũ đổi mới gia dụng</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Trợ giá ngay 500.000₫ - 2.000.000₫</p>
              </div>
              <div className="w-12 h-12 bg-rose-50 text-[#d70018] rounded-full flex items-center justify-center font-bold text-sm shrink-0">
                -2TR
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border border-slate-200 flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-bold text-blue-600 uppercase">Hỗ trợ tài chính</span>
                <h4 className="text-xs font-bold text-slate-900 mt-0.5">Trả góp 0% qua thẻ / CCCD</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Tính khoản góp tức thì trên từng máy</p>
              </div>
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center font-bold text-sm shrink-0">
                0%
              </div>
            </div>

            <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-lg border border-amber-200 flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-bold text-amber-700 uppercase">Bảo hành điện tử</span>
                <h4 className="text-xs font-bold text-slate-900 mt-0.5">Tra cứu bằng mã Serial</h4>
                <p className="text-[11px] text-slate-600 mt-0.5">Dữ liệu đồng bộ từ hệ thống Prisma DB</p>
              </div>
              <Link
                href="/tra-cuu-bao-hanh"
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold rounded transition shrink-0"
              >
                Tra cứu
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FLASH SALE SECTION */}
      <section id="flash-sale-section" className="max-w-7xl w-full mx-auto px-4 mb-6">
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
          <div className="bg-gradient-to-r from-[#d70018] to-rose-700 text-white p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 font-black text-sm tracking-tight">
                <Flame className="w-5 h-5 text-amber-300 fill-amber-300" />
                GIỜ VÀNG GIÁ SỐC
              </div>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-white/80">Kết thúc trong:</span>
                <span className="bg-black/40 text-white font-mono font-bold px-1.5 py-0.5 rounded">
                  {String(countdown.hours).padStart(2, "0")}
                </span>
                :
                <span className="bg-black/40 text-white font-mono font-bold px-1.5 py-0.5 rounded">
                  {String(countdown.minutes).padStart(2, "0")}
                </span>
                :
                <span className="bg-black/40 text-white font-mono font-bold px-1.5 py-0.5 rounded">
                  {String(countdown.seconds).padStart(2, "0")}
                </span>
              </div>
            </div>

            <Link href="/sanpham" className="text-xs text-white/95 font-bold hover:underline">
              Xem tất cả sản phẩm →
            </Link>
          </div>

          <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
            {flashSaleProducts.map((item) => {
              const total = Math.max(1, item.totalStock);
              const percent = Math.min(100, Math.round((item.soldCount / total) * 100));
              return (
                <div
                  key={`flash-${item.id}`}
                  className="border border-slate-100 hover:border-slate-300 rounded-lg p-3 flex flex-col justify-between transition group"
                >
                  <div>
                    <Link
                      href={`/sanpham/${item.id}`}
                      className="relative bg-slate-50 aspect-square rounded flex items-center justify-center p-2 mb-2 block"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition"
                      />
                      {item.discount > 0 && (
                        <span className="absolute top-1.5 left-1.5 bg-[#d70018] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded">
                          -{item.discount}%
                        </span>
                      )}
                    </Link>
                    <Link href={`/sanpham/${item.id}`}>
                      <h4 className="text-xs font-bold text-slate-800 line-clamp-2 leading-snug hover:text-[#d70018]">
                        {item.name}
                      </h4>
                    </Link>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="text-sm font-black text-[#d70018]">
                        {item.price.toLocaleString("vi-VN")}₫
                      </span>
                      {item.oldPrice > item.price && (
                        <span className="text-[10px] text-slate-400 line-through">
                          {item.oldPrice.toLocaleString("vi-VN")}₫
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flash-progress mb-1">
                      <div className="flash-progress-bar" style={{ width: `${percent}%` }} />
                      <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white drop-shadow">
                        ĐÃ BÁN {item.soldCount}/{item.totalStock}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={item.stock <= 0}
                      onClick={() => {
                        addToCart(item, 1, true);
                        toast.success(`Đã thêm "${item.name}" vào giỏ hàng`);
                      }}
                      className="w-full py-1.5 mt-2 bg-[#d70018] hover:bg-[#b30014] disabled:bg-slate-300 text-white text-xs font-bold rounded transition"
                    >
                      {item.stock > 0 ? "Mua ngay" : "Hết hàng"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* MAIN CATALOGUE & FACETED FILTERS */}
      <main className="max-w-7xl w-full mx-auto px-4 mb-16 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-3 space-y-4">
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="font-bold text-xs uppercase text-slate-800 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#d70018]" />
                  Bộ lọc tìm kiếm
                </span>
                {(selectedBrand !== "all" || priceRange !== "all" || activeCategory !== "all" || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBrand("all");
                      setPriceRange("all");
                      setActiveCategory("all");
                      setSearchQuery("");
                    }}
                    className="text-[11px] text-[#d70018] hover:underline"
                  >
                    Thiết lập lại
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Hãng sản xuất</label>
                <div className="space-y-1 text-xs">
                  {["all", "Philips", "Ecovacs", "Xiaomi", "Sunhouse", "Kangaroo", "LG", "BlueStone", "Tefal"].map(
                    (b) => (
                      <label
                        key={b}
                        className="flex items-center gap-2 cursor-pointer hover:text-[#d70018] py-0.5"
                      >
                        <input
                          type="radio"
                          name="brandFilter"
                          checked={selectedBrand === b}
                          onChange={() => setSelectedBrand(b)}
                          className="text-[#d70018]"
                        />
                        <span>{b === "all" ? "Tất cả các hãng" : b}</span>
                      </label>
                    )
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <label className="block text-xs font-bold text-slate-700 mb-2">Khoảng giá</label>
                <div className="space-y-1.5 text-xs">
                  {[
                    { id: "all", label: "Tất cả mức giá" },
                    { id: "under-1m", label: "Dưới 1 triệu" },
                    { id: "1m-3m", label: "1 triệu - 3 triệu" },
                    { id: "3m-7m", label: "3 triệu - 7 triệu" },
                    { id: "over-7m", label: "Trên 7 triệu" },
                  ].map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 cursor-pointer hover:text-[#d70018] py-0.5"
                    >
                      <input
                        type="radio"
                        name="priceFilter"
                        checked={priceRange === item.id}
                        onChange={() => setPriceRange(item.id)}
                        className="text-[#d70018]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 text-xs space-y-2 text-slate-600">
                <label className="block text-xs font-bold text-slate-700 mb-2">Dịch vụ & Tiện ích</label>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Trả góp 0% lãi suất
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Giao hàng hỏa tốc 2H
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Đổi trả miễn phí 30 ngày
                </div>
              </div>
            </div>
          </aside>

          <section className="lg:col-span-9 space-y-4">
            <div className="bg-white p-3 px-4 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="text-xs text-slate-600">
                Hiển thị <b className="text-slate-900">{filteredProducts.length}</b> sản phẩm phù hợp
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Ưu tiên hiển thị:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="border border-slate-200 rounded px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:border-[#d70018]"
                >
                  <option value="popular">Bán chạy nhất</option>
                  <option value="price-asc">Giá từ thấp đến cao</option>
                  <option value="price-desc">Giá từ cao đến thấp</option>
                  <option value="reviews">Được đánh giá nhiều nhất</option>
                </select>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center border border-slate-200">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400 mb-3">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">Không tìm thấy sản phẩm nào</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Vui lòng thử bỏ bớt bộ lọc hoặc gõ từ khóa tìm kiếm khác.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onOpenInstallment={setInstallmentProduct}
                    onOpenDelivery={setDeliveryProduct}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />

      <CompareModal open={isCompareOpen} onClose={() => setIsCompareOpen(false)} />
      <InstallmentModal product={installmentProduct} onClose={() => setInstallmentProduct(null)} />
      <DeliveryModal product={deliveryProduct} onClose={() => setDeliveryProduct(null)} />

      {/* Real Quick Warranty Lookup Modal */}
      {isWarrantyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsWarrantyOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="relative bg-white rounded-lg shadow-2xl max-w-lg w-full p-6 z-10">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#d70018]" />
                <h3 className="font-bold text-sm text-slate-900">
                  Tra cứu Bảo hành Điện tử e-Warranty
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWarrantyOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  lookupWarranty(warrantyQuery);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={warrantyQuery}
                  onChange={(e) => setWarrantyQuery(e.target.value)}
                  placeholder="Nhập Serial (SN-88921-T9) hoặc SĐT..."
                  className="flex-1 border border-slate-200 rounded p-2.5 font-mono text-xs focus:border-[#d70018] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={warrantyLoading}
                  className="px-4 py-2 bg-[#d70018] hover:bg-[#b30014] text-white font-bold rounded flex items-center gap-1"
                >
                  {warrantyLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Tra cứu
                </button>
              </form>

              {warrantyResults.length === 0 && !warrantyLoading ? (
                <div className="text-center py-6 text-slate-500">
                  Không tìm thấy mã bảo hành <b>{warrantyQuery}</b> trong cơ sở dữ liệu.
                </div>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {warrantyResults.map((w) => (
                    <div key={w.id} className="bg-slate-50 border border-slate-200 rounded p-4 space-y-2">
                      <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                        <span className="font-bold text-slate-900 text-sm">{w.productName}</span>
                        <span className="bg-emerald-600 text-white font-bold text-[10px] px-2 py-0.5 rounded">
                          {w.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                        <div>
                          Serial: <b className="font-mono text-slate-900">{w.serialNumber}</b>
                        </div>
                        <div>
                          Khách hàng: <b className="text-slate-900">{w.customerName}</b>
                        </div>
                        <div>
                          Kích hoạt: <b>{new Date(w.activatedAt).toLocaleDateString("vi-VN")}</b>
                        </div>
                        <div>
                          Hết hạn: <b>{new Date(w.expiresAt).toLocaleDateString("vi-VN")}</b>
                        </div>
                      </div>
                      <div className="pt-1 flex justify-between items-center">
                        <span className="text-emerald-700 font-bold text-[11px]">
                          ✓ Còn {w.daysRemaining} ngày bảo hành
                        </span>
                        <Link
                          href={`/tra-cuu-bao-hanh?q=${encodeURIComponent(w.serialNumber)}`}
                          className="text-[#d70018] font-bold hover:underline"
                        >
                          Chi tiết & Báo lỗi →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
