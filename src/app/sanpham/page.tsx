"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Search, SlidersHorizontal } from "lucide-react";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";
import ProductCard from "@/src/components/ProductCard";
import {
  CompareModal,
  DeliveryModal,
  InstallmentModal,
} from "@/src/components/ProductUtilitiesModals";
import type { ProductDTO } from "@/src/lib/types";

const BRANDS = [
  "all",
  "Philips",
  "Ecovacs",
  "Roborock",
  "Xiaomi",
  "Lock&Lock",
  "Sunhouse",
  "Kangaroo",
  "Karofi",
  "Sharp",
  "Toshiba",
  "LG",
  "Electrolux",
  "BlueStone",
  "Tefal",
];

function CatalogInner({ initialCat, initialQ }: { initialCat: string; initialQ: string }) {
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeCategory, setActiveCategory] = useState(initialCat);
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [selectedBrand, setSelectedBrand] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [sortBy, setSortBy] = useState("popular");

  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [installmentProduct, setInstallmentProduct] = useState<ProductDTO | null>(null);
  const [deliveryProduct, setDeliveryProduct] = useState<ProductDTO | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/products", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.products)) {
          setProducts(data.products);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchCat = activeCategory === "all" || p.cat === activeCategory;
        const matchBrand =
          selectedBrand === "all" || p.brand.toLowerCase() === selectedBrand.toLowerCase();
        const q = searchQuery.toLowerCase().trim();
        const matchSearch =
          !q ||
          p.sku.toLowerCase().includes(q) ||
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
  }, [products, activeCategory, selectedBrand, priceRange, searchQuery, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8]">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onCategorySelect={setActiveCategory}
        onOpenCompare={() => setIsCompareOpen(true)}
      />

      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="font-bold text-xs uppercase text-slate-800 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#d70018]" />
                  Bộ lọc nâng cao
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("all");
                    setSelectedBrand("all");
                    setPriceRange("all");
                    setSearchQuery("");
                  }}
                  className="text-[11px] text-[#d70018] hover:underline"
                >
                  Đặt lại
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Hãng sản xuất</label>
                <div className="space-y-1.5 text-xs">
                  {BRANDS.map((b) => (
                    <label
                      key={b}
                      className="flex items-center gap-2 cursor-pointer hover:text-[#d70018]"
                    >
                      <input
                        type="radio"
                        name="catalogBrand"
                        checked={selectedBrand === b}
                        onChange={() => setSelectedBrand(b)}
                      />
                      <span>{b === "all" ? "Tất cả các hãng" : b}</span>
                    </label>
                  ))}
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
                      className="flex items-center gap-2 cursor-pointer hover:text-[#d70018]"
                    >
                      <input
                        type="radio"
                        name="catalogPrice"
                        checked={priceRange === item.id}
                        onChange={() => setPriceRange(item.id)}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Product list */}
          <section className="lg:col-span-9 space-y-4">
            <div className="bg-white p-3 px-4 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="text-xs text-slate-600">
                Tìm thấy <b className="text-slate-900">{filteredProducts.length}</b> thiết bị chính hãng
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="border border-slate-200 rounded px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:border-[#d70018]"
                >
                  <option value="popular">Bán chạy nhất</option>
                  <option value="price-asc">Giá thấp → cao</option>
                  <option value="price-desc">Giá cao → thấp</option>
                  <option value="reviews">Đánh giá cao nhất</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="bg-white rounded-lg p-16 text-center border border-slate-200 flex flex-col items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#d70018]" />
                <span>Đang tải danh sách sản phẩm từ cơ sở dữ liệu...</span>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center border border-slate-200">
                <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <div className="font-bold text-sm text-slate-800">Không tìm thấy sản phẩm nào</div>
                <p className="text-xs text-slate-500 mt-1">
                  Hãy thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.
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
    </div>
  );
}

function CatalogContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("cat") || "all";
  const initialQ = searchParams.get("q") || "";
  return <CatalogInner key={`${initialCat}::${initialQ}`} initialCat={initialCat} initialQ={initialQ} />;
}

export default function SanPhamPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f4f6f8] text-xs text-slate-500">
          Đang tải danh mục sản phẩm...
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
