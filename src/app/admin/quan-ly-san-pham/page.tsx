"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { CategoryDTO, ProductDTO } from "@/src/lib/types";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // New product form
  const [name, setName] = useState("");
  const [model, setModel] = useState("");
  const [brand, setBrand] = useState("Philips");
  const [categorySlug, setCategorySlug] = useState("noichien");
  const [price, setPrice] = useState("1990000");
  const [oldPrice, setOldPrice] = useState("2590000");
  const [stock, setStock] = useState("20");
  const [power, setPower] = useState("1400W");
  const [capacity, setCapacity] = useState("4.5 Lít");
  const [warrantyMonths, setWarrantyMonths] = useState("24");
  const [image, setImage] = useState("/products/hd9252-90.jpg");
  const [description, setDescription] = useState("");

  const loadData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/products?includeInactive=true", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();
      if (prodData?.success) setProducts(prodData.products);
      if (catData?.success) setCategories(catData.categories);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          model,
          brand,
          categorySlug,
          price: Number(price),
          oldPrice: Number(oldPrice),
          stock: Number(stock),
          power,
          capacity,
          warrantyMonths: Number(warrantyMonths),
          image,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || "Không thể thêm sản phẩm.");
        return;
      }
      toast.success(data.message);
      setShowAddModal(false);
      setName("");
      setModel("");
      setDescription("");
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickUpdate = async (
    id: number,
    payload: { stock?: number; price?: number; isFlashSale?: boolean; isActive?: boolean }
  ) => {
    const res = await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Cập nhật thất bại.");
      return;
    }
    toast.success("Đã cập nhật sản phẩm.");
    await loadData();
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Không thể xóa sản phẩm.");
      return;
    }
    toast.success(data.message);
    await loadData();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-black text-slate-900">Quản lý Danh mục & Sản phẩm</h1>
          <p className="text-xs text-slate-500">
            Thêm, cập nhật giá/tồn kho, gắn nhãn Flash Sale hoặc ẩn/xóa sản phẩm.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold rounded flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm sản phẩm mới</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 flex justify-center text-xs text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#d70018]" />
            Đang tải danh sách sản phẩm...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Sản phẩm</th>
                  <th className="py-3 px-4">Model / Hãng</th>
                  <th className="py-3 px-4">Giá bán</th>
                  <th className="py-3 px-4">Tồn kho</th>
                  <th className="py-3 px-4">Flash Sale</th>
                  <th className="py-3 px-4">Hiển thị</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-10 h-10 object-contain rounded border border-slate-200 bg-white p-0.5 shrink-0"
                        />
                        <div className="max-w-xs">
                          <div className="font-bold text-slate-900 line-clamp-1">{p.name}</div>
                          <div className="text-[10px] text-slate-400">
                            BH {p.specs.warrantyMonths}T · Đã bán {p.soldCount}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-[#d70018] text-[11px]">{p.sku}</div>
                      <div className="font-mono font-bold text-slate-700">{p.model}</div>
                      <div className="text-[10px] text-slate-400">{p.brand}</div>
                    </td>
                    <td className="py-3 px-4 font-black text-[#d70018]">
                      {p.price.toLocaleString("vi-VN")}₫
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(p.id, { stock: Math.max(0, p.stock - 1) })}
                          className="w-5 h-5 rounded border border-slate-300 bg-white font-bold"
                        >
                          -
                        </button>
                        <span className="font-bold w-6 text-center">{p.stock}</span>
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(p.id, { stock: p.stock + 5 })}
                          className="w-5 h-5 rounded border border-slate-300 bg-white font-bold"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleQuickUpdate(p.id, { isFlashSale: !p.isFlashSale })}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.isFlashSale
                            ? "bg-rose-100 text-[#d70018]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {p.isFlashSale ? "Đang Sale" : "Bình thường"}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleQuickUpdate(p.id, { isActive: !p.isActive })}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {p.isActive ? "Đang bán" : "Đang ẩn"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Xóa / Ẩn sản phẩm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setShowAddModal(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="relative bg-white rounded-lg shadow-2xl max-w-lg w-full p-6 z-10 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-bold text-sm text-slate-900">Thêm thiết bị gia dụng mới</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="py-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Tên sản phẩm *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Nồi chiên không dầu Philips NA221 4.2L"
                  className="w-full border border-slate-300 rounded px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Mã Model *</label>
                  <input
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="VD: NA221-00"
                    className="w-full border border-slate-300 rounded px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Thương hiệu *</label>
                  <input
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Danh mục</label>
                  <select
                    value={categorySlug}
                    onChange={(e) => setCategorySlug(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Hình ảnh</label>
                  <select
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2 bg-white"
                  >
                    <option value="/products/hd9252-90.jpg">Nồi chiên Philips</option>
                    <option value="/products/ey201d.jpg">Nồi chiên Tefal Inox</option>
                    <option value="/products/t9-aivi.jpg">Robot hút bụi Ecovacs</option>
                    <option value="/products/rcb-5936.jpg">Nồi cơm điện tử</option>
                    <option value="/products/shd6868.jpg">Bếp từ đơn</option>
                    <option value="/products/xiaomi-4pro.jpg">Máy lọc không khí</option>
                    <option value="/products/kg100hp.jpg">Máy lọc nước RO</option>
                    <option value="/products/fv1450h2b.jpg">Máy giặt sấy LG</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Giá bán (₫) *</label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Giá niêm yết</label>
                  <input
                    type="number"
                    value={oldPrice}
                    onChange={(e) => setOldPrice(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Tồn kho</label>
                  <input
                    type="number"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Công suất</label>
                  <input
                    value={power}
                    onChange={(e) => setPower(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Dung tích</label>
                  <input
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Bảo hành (tháng)</label>
                  <input
                    type="number"
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Mô tả chi tiết</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-slate-300 rounded px-3 py-2"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-[#d70018] hover:bg-[#b30014] text-white font-bold rounded flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Lưu sản phẩm vào Database</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
