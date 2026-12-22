"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Plus, ShieldCheck, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import type { ProductDTO, WarrantyClaimDTO, WarrantyDTO } from "@/src/lib/types";

export default function AdminWarrantiesPage() {
  const [warranties, setWarranties] = useState<WarrantyDTO[]>([]);
  const [claims, setClaims] = useState<WarrantyClaimDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"warranties" | "claims">("warranties");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number>(1);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [serialInput, setSerialInput] = useState("");
  const [durationMonths, setDurationMonths] = useState("24");
  const [submitting, setSubmitting] = useState(false);

  const [noteByClaim, setNoteByClaim] = useState<Record<string, string>>({});

  const loadAll = async () => {
    try {
      const [wRes, cRes, pRes] = await Promise.all([
        fetch("/api/warranties?scope=admin", { cache: "no-store" }),
        fetch("/api/warranties/claims?scope=admin", { cache: "no-store" }),
        fetch("/api/products", { cache: "no-store" }),
      ]);
      const [wData, cData, pData] = await Promise.all([wRes.json(), cRes.json(), pRes.json()]);
      if (wData?.success) setWarranties(wData.warranties);
      if (cData?.success) setClaims(cData.claims);
      if (pData?.success && Array.isArray(pData.products)) {
        setProducts(pData.products);
        if (pData.products.length > 0) setSelectedProductId(pData.products[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleCreateWarranty = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/warranties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProductId,
          customerName,
          customerPhone,
          serialNumber: serialInput || undefined,
          durationMonths: Number(durationMonths),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || "Không thể kích hoạt bảo hành.");
        return;
      }
      toast.success(data.message);
      setShowCreateModal(false);
      setCustomerName("");
      setCustomerPhone("");
      setSerialInput("");
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateClaim = async (claimId: string, status: string) => {
    const res = await fetch("/api/warranties/claims", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: claimId,
        status,
        technicianNote: noteByClaim[claimId],
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Không thể cập nhật phiếu bảo hành.");
      return;
    }
    toast.success(data.message);
    await loadAll();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-black text-slate-900">
            Quản lý Bảo hành Điện tử & Yêu cầu Sửa chữa
          </h1>
          <p className="text-xs text-slate-500">
            Theo dõi toàn bộ Serial đã kích hoạt và xử lý tiếp nhận sửa chữa từ khách hàng.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold rounded flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Kích hoạt Serial mới</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 text-xs">
        <button
          type="button"
          onClick={() => setTab("warranties")}
          className={`px-4 py-2 rounded-lg font-bold border flex items-center gap-1.5 ${
            tab === "warranties"
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-200"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Phiếu Bảo hành ({warranties.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("claims")}
          className={`px-4 py-2 rounded-lg font-bold border flex items-center gap-1.5 ${
            tab === "claims"
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-200"
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Yêu cầu Sửa chữa ({claims.length})</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 flex justify-center text-xs text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#d70018]" />
            Đang tải dữ liệu bảo hành...
          </div>
        ) : tab === "warranties" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Serial / Mã BH</th>
                  <th className="py-3 px-4">Thiết bị</th>
                  <th className="py-3 px-4">Khách hàng</th>
                  <th className="py-3 px-4">Kích hoạt / Hết hạn</th>
                  <th className="py-3 px-4">Còn lại</th>
                  <th className="py-3 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {warranties.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">{w.serialNumber}</div>
                      <div className="text-[10px] font-mono text-blue-700">{w.warrantyCode}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{w.productName}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold">{w.customerName}</div>
                      <div className="text-[10px] font-mono text-slate-400">{w.customerPhone}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{new Date(w.activatedAt).toLocaleDateString("vi-VN")}</div>
                      <div className="text-[10px] text-slate-400">
                        → {new Date(w.expiresAt).toLocaleDateString("vi-VN")}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-700">
                      {w.daysRemaining} ngày
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          w.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-700"
                            : w.status === "REPAIRING"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {w.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {claims.map((cl) => (
              <div key={cl.id} className="p-4 text-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-blue-700">{cl.claimCode}</span>
                    <span className="font-bold text-slate-900">{cl.warranty?.productName}</span>
                    <span className="font-mono text-slate-500">({cl.warranty?.serialNumber})</span>
                  </div>
                  <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-bold">
                    {cl.status}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded border border-slate-200">
                  <div className="text-slate-700">
                    <b>Mô tả lỗi:</b> {cl.issueDesc}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    SĐT liên hệ: <b className="font-mono">{cl.customerPhone}</b> · Tạo lúc{" "}
                    {new Date(cl.createdAt).toLocaleString("vi-VN")}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={noteByClaim[cl.id] ?? cl.technicianNote ?? ""}
                    onChange={(e) =>
                      setNoteByClaim((prev) => ({ ...prev, [cl.id]: e.target.value }))
                    }
                    placeholder="Ghi chú kỹ thuật viên..."
                    className="flex-1 min-w-[220px] border border-slate-300 rounded px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateClaim(cl.id, "IN_PROGRESS")}
                    className="px-3 py-1.5 bg-amber-600 text-white rounded font-bold text-[11px]"
                  >
                    Đang sửa chữa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateClaim(cl.id, "RESOLVED")}
                    className="px-3 py-1.5 bg-emerald-600 text-white rounded font-bold text-[11px]"
                  >
                    Hoàn tất bảo hành
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Warranty Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setShowCreateModal(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="relative bg-white rounded-lg shadow-2xl max-w-md w-full p-6 z-10">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-bold text-sm text-slate-900">Kích hoạt Serial Bảo hành mới</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWarranty} className="py-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Sản phẩm *</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded px-3 py-2 bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.model})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Mã Serial (để trống để tự sinh)</label>
                <input
                  value={serialInput}
                  onChange={(e) => setSerialInput(e.target.value)}
                  placeholder="VD: SN-99100-HD"
                  className="w-full border border-slate-300 rounded px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Họ tên khách hàng *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="w-full border border-slate-300 rounded px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">SĐT khách hàng *</label>
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0982175968"
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Thời hạn (tháng)</label>
                  <input
                    type="number"
                    value={durationMonths}
                    onChange={(e) => setDurationMonths(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-[#d70018] hover:bg-[#b30014] text-white font-bold rounded flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Kích hoạt ngay</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
