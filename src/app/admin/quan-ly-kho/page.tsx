"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Check,
  Copy,
  History,
  Loader2,
  PackageCheck,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Warehouse,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { InventoryLogDTO, ProductDTO } from "@/src/lib/types";

interface InventorySummary {
  totalSkus: number;
  totalUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  inventoryValue: number;
}

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [logs, setLogs] = useState<InventoryLogDTO[]>([]);
  const [summary, setSummary] = useState<InventorySummary>({
    totalSkus: 0,
    totalUnits: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    inventoryValue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "in" | "low" | "out">("all");
  const [copiedSku, setCopiedSku] = useState<string | null>(null);

  // Modal state for import/export/adjust
  const [activeProduct, setActiveProduct] = useState<ProductDTO | null>(null);
  const [actionType, setActionType] = useState<"IMPORT" | "EXPORT" | "ADJUST">("IMPORT");
  const [quantity, setQuantity] = useState("10");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadInventory = useCallback(async (q?: string, status?: string) => {
    try {
      const params = new URLSearchParams();
      if (q && q.trim()) params.set("q", q.trim());
      if (status && status !== "all") params.set("status", status);
      const res = await fetch(`/api/inventory?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (data?.success) {
        setSummary(data.summary);
        setProducts(data.products || []);
        setLogs(data.logs || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadInventory(searchQuery, statusFilter);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, statusFilter, loadInventory]);

  const handleCopySku = (sku: string) => {
    navigator.clipboard.writeText(sku);
    setCopiedSku(sku);
    toast.success(`Đã sao chép mã SKU: ${sku}`);
    setTimeout(() => setCopiedSku(null), 1500);
  };

  const openStockModal = (product: ProductDTO, type: "IMPORT" | "EXPORT" | "ADJUST") => {
    setActiveProduct(product);
    setActionType(type);
    setQuantity(type === "ADJUST" ? String(product.stock) : "10");
    setNote("");
  };

  const handleSubmitStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: activeProduct.id,
          type: actionType,
          quantity: Number(quantity),
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || "Không thể cập nhật kho hàng.");
        return;
      }
      toast.success(data.message);
      setActiveProduct(null);
      await loadInventory(searchQuery, statusFilter);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#d70018]" />
            <span>Quản lý Kho hàng &amp; Mã tra cứu (SKU)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Theo dõi tồn kho thực tế, tra cứu nhanh theo mã SKU riêng và ghi nhận phiếu nhập/xuất kho.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadInventory(searchQuery, statusFilter)}
          className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg flex items-center gap-1.5 w-fit"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới kho</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Tổng mặt hàng (SKU)</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{summary.totalSkus}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Mỗi SP có 1 mã tra cứu riêng</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Tổng tồn kho</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {summary.totalUnits.toLocaleString("vi-VN")}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Sản phẩm sẵn sàng xuất bán</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>Cảnh báo tồn kho</span>
          </div>
          <div className="text-2xl font-black text-amber-600 mt-1">
            {summary.lowStockCount + summary.outOfStockCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {summary.outOfStockCount} hết hàng · {summary.lowStockCount} sắp hết (≤10)
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Giá trị tồn kho</div>
          <div className="text-xl font-black text-[#d70018] mt-1">
            {summary.inventoryValue.toLocaleString("vi-VN")}₫
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Ước tính theo giá bán hiện tại</div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tra cứu nhanh theo Mã SKU (VD: GDV-NC-001), Model hoặc Tên SP..."
            className="w-full h-9 pl-9 pr-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#d70018]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: "Tất cả" },
              { id: "in", label: "Sẵn hàng (>10)" },
              { id: "low", label: "Sắp hết (1-10)" },
              { id: "out", label: "Hết hàng (0)" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                statusFilter === tab.id
                  ? "bg-[#d70018] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#d70018]" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Mã tra cứu (SKU)</th>
                  <th className="py-3 px-4">Mặt hàng</th>
                  <th className="py-3 px-4">Danh mục / Hãng</th>
                  <th className="py-3 px-4">Đơn giá</th>
                  <th className="py-3 px-4 text-center">Tồn kho</th>
                  <th className="py-3 px-4 text-center">Đã bán</th>
                  <th className="py-3 px-4 text-right">Nghiệp vụ kho</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      Không tìm thấy mặt hàng nào khớp với từ khóa tra cứu.
                    </td>
                  </tr>
                ) : (
                  products.map((p) => {
                    const isOut = p.stock <= 0;
                    const isLow = p.stock > 0 && p.stock <= 10;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleCopySku(p.sku)}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-rose-50 text-[#d70018] border border-rose-200 font-mono font-bold hover:bg-rose-100"
                            title="Bấm để sao chép mã SKU"
                          >
                            <span>{p.sku}</span>
                            {copiedSku === p.sku ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-70" />
                            )}
                          </button>
                          <div className="text-[10px] font-mono text-slate-400 mt-1">
                            Model: {p.model}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-9 h-9 object-contain rounded border border-slate-200 bg-white p-0.5 shrink-0"
                            />
                            <div className="max-w-xs font-bold text-slate-900 line-clamp-2">
                              {p.name}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-700">
                            {p.categoryName || p.cat}
                          </div>
                          <div className="text-[10px] text-slate-400">{p.brand}</div>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">
                          {p.price.toLocaleString("vi-VN")}₫
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-black text-xs ${
                              isOut
                                ? "bg-rose-100 text-rose-700"
                                : isLow
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {p.stock}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-semibold text-slate-600">
                          {p.soldCount}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openStockModal(p, "IMPORT")}
                              className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] flex items-center gap-1"
                            >
                              <ArrowDownCircle className="w-3 h-3" />
                              <span>Nhập</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openStockModal(p, "EXPORT")}
                              className="px-2.5 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold text-[11px] flex items-center gap-1"
                            >
                              <ArrowUpCircle className="w-3 h-3" />
                              <span>Xuất</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openStockModal(p, "ADJUST")}
                              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1"
                            >
                              <SlidersHorizontal className="w-3 h-3" />
                              <span>Kiểm kê</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inventory History Logs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-[#d70018]" />
            <span>Nhật ký Xuất / Nhập Kho gần đây</span>
          </h2>
          <span className="text-[11px] text-slate-400">Hiển thị {logs.length} phiếu gần nhất</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
              <tr>
                <th className="py-2.5 px-4">Mã phiếu</th>
                <th className="py-2.5 px-4">Mã SKU</th>
                <th className="py-2.5 px-4">Sản phẩm</th>
                <th className="py-2.5 px-4">Loại</th>
                <th className="py-2.5 px-4 text-center">Biến động</th>
                <th className="py-2.5 px-4 text-center">Tồn trước → sau</th>
                <th className="py-2.5 px-4">Ghi chú</th>
                <th className="py-2.5 px-4">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-700">{log.logCode}</td>
                  <td className="py-2.5 px-4 font-mono font-bold text-[#d70018]">{log.sku}</td>
                  <td className="py-2.5 px-4 max-w-xs truncate font-medium text-slate-800">
                    {log.productName}
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.type === "IMPORT"
                          ? "bg-emerald-100 text-emerald-700"
                          : log.type === "ORDER"
                          ? "bg-blue-100 text-blue-700"
                          : log.type === "EXPORT"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {log.type === "IMPORT"
                        ? "Nhập kho"
                        : log.type === "ORDER"
                        ? "Bán hàng"
                        : log.type === "EXPORT"
                        ? "Xuất kho"
                        : "Kiểm kê"}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center font-black">
                    <span className={log.quantityChange >= 0 ? "text-emerald-600" : "text-rose-600"}>
                      {log.quantityChange >= 0 ? `+${log.quantityChange}` : log.quantityChange}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center font-mono text-slate-600">
                    {log.stockBefore} → <b className="text-slate-900">{log.stockAfter}</b>
                  </td>
                  <td className="py-2.5 px-4 text-slate-500 max-w-xs truncate">{log.note || "—"}</td>
                  <td className="py-2.5 px-4 text-slate-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString("vi-VN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nhập / Xuất / Kiểm kê */}
      {activeProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#101828] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <PackageCheck className="w-4 h-4 text-emerald-400" />
                <span>
                  {actionType === "IMPORT"
                    ? "Phiếu Nhập Kho"
                    : actionType === "EXPORT"
                    ? "Phiếu Xuất Kho"
                    : "Kiểm Kê Điều Chỉnh Tồn Kho"}
                </span>
              </div>
              <button type="button" onClick={() => setActiveProduct(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitStock} className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                <div className="font-mono font-bold text-[#d70018]">{activeProduct.sku}</div>
                <div className="font-bold text-slate-900">{activeProduct.name}</div>
                <div className="text-slate-500">
                  Tồn kho hiện tại: <b className="text-slate-900">{activeProduct.stock}</b> sản phẩm
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {actionType === "ADJUST"
                    ? "Số lượng tồn kho thực tế sau kiểm kê *"
                    : actionType === "IMPORT"
                    ? "Số lượng nhập thêm vào kho *"
                    : "Số lượng xuất khỏi kho *"}
                </label>
                <input
                  type="number"
                  required
                  min={actionType === "ADJUST" ? 0 : 1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Lý do / Ghi chú phiếu kho</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    actionType === "IMPORT"
                      ? "VD: Nhập lô hàng nhà cung cấp tháng 12"
                      : actionType === "EXPORT"
                      ? "VD: Xuất giao đại lý / hàng trưng bày"
                      : "VD: Kiểm kê định kỳ cuối tháng"
                  }
                  className="w-full h-9 px-3 border border-slate-300 rounded"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveProduct(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#d70018] hover:bg-[#b30014] text-white rounded-lg font-bold flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Xác nhận lưu kho</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
