"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Printer,
  Search,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";
import type { WarrantyDTO } from "@/src/lib/types";

function WarrantyLookupContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "SN-88921-T9";

  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<WarrantyDTO[]>([]);
  const [myWarranties, setMyWarranties] = useState<WarrantyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);

  // Repair claim form state
  const [claimSerial, setClaimSerial] = useState("");
  const [claimPhone, setClaimPhone] = useState("");
  const [claimIssue, setClaimIssue] = useState("");
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const performSearch = async (target: string) => {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetch(`/api/warranties?q=${encodeURIComponent(clean)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data.warranties)) {
        setResults(data.warranties);
        if (data.warranties.length > 0 && !claimSerial) {
          setClaimSerial(data.warranties[0].serialNumber);
        }
      }
    } catch {
      toast.error("Không thể kết nối máy chủ tra cứu bảo hành.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch(`/api/warranties?q=${encodeURIComponent(initialQ.trim())}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setHasSearched(true);
        if (data?.success && Array.isArray(data.warranties)) {
          setResults(data.warranties);
          if (data.warranties.length > 0) {
            setClaimSerial((prev) => prev || data.warranties[0].serialNumber);
          }
        }
      })
      .catch(() => {
        // Offline safe
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    fetch("/api/warranties?mine=1", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.warranties)) {
          setMyWarranties(data.warranties);
        }
      })
      .catch(() => {
        // Not logged in
      });

    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.authenticated && data?.user?.phone) {
          setClaimPhone(data.user.phone);
        }
      })
      .catch(() => {
        // Offline safe
      });

    return () => {
      active = false;
    };
  }, [initialQ]);

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingClaim(true);
    try {
      const res = await fetch("/api/warranties/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serialNumber: claimSerial,
          customerPhone: claimPhone,
          issueDesc: claimIssue,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || "Không thể gửi yêu cầu bảo hành.");
        return;
      }
      toast.success(data.message);
      setClaimIssue("");
      await performSearch(claimSerial);
    } catch {
      toast.error("Lỗi kết nối khi gửi yêu cầu bảo hành.");
    } finally {
      setSubmittingClaim(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8]">
      <Header />

      <main className="max-w-6xl w-full mx-auto px-4 py-6 flex-1 space-y-6">
        {/* Hero Search Box */}
        <section className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase">
            <ShieldCheck className="w-4 h-4" />
            Trung tâm Tra cứu & Bảo hành Điện tử e-Warranty
          </div>
          <h1 className="text-2xl font-black">
            Kiểm tra thời hạn bảo hành thiết bị gia dụng chính hãng
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            Tra cứu trực tiếp từ cơ sở dữ liệu theo Mã Serial trên thân máy (VD: SN-88921-T9), Mã phiếu bảo hành (BH-88921) hoặc Số điện thoại mua hàng.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              performSearch(query);
            }}
            className="flex flex-col sm:flex-row gap-2 max-w-xl"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập Serial (SN-88921-T9) hoặc SĐT (0982175968)..."
              className="flex-1 bg-white text-slate-900 px-4 py-2.5 rounded-lg text-xs font-mono font-semibold focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-[#d70018] hover:bg-[#b30014] text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Tra cứu ngay</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
            <span>Mẫu thử nhanh:</span>
            {["SN-88921-T9", "SN-44120-HD", "SN-12903-AP4", "0982175968"].map((sample) => (
              <button
                type="button"
                key={sample}
                onClick={() => {
                  setQuery(sample);
                  performSearch(sample);
                }}
                className="bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded font-mono transition"
              >
                {sample}
              </button>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Search Results */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-bold text-sm text-slate-900">
                  Kết quả tra cứu ({results.length} thiết bị)
                </h2>
                {results.length > 0 && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="text-xs font-bold text-slate-700 hover:text-[#d70018] flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    In thẻ bảo hành
                  </button>
                )}
              </div>

              {loading ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Đang truy vấn dữ liệu bảo hành...
                </div>
              ) : hasSearched && results.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Không tìm thấy thông tin bảo hành khớp với từ khóa <b>{query}</b>.
                </div>
              ) : (
                <div className="space-y-4">
                  {results.map((w) => (
                    <div
                      key={w.id}
                      className="border border-slate-200 rounded-lg p-4 bg-slate-50/70 space-y-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                        <div>
                          <div className="font-bold text-sm text-slate-900">{w.productName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            Model: {w.productModel}
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                            w.status === "ACTIVE"
                              ? "bg-emerald-600 text-white"
                              : w.status === "REPAIRING"
                              ? "bg-amber-500 text-white"
                              : "bg-slate-400 text-white"
                          }`}
                        >
                          {w.status === "ACTIVE"
                            ? "ĐANG CÒN BẢO HÀNH"
                            : w.status === "REPAIRING"
                            ? "ĐANG XỬ LÝ SỬA CHỮA"
                            : "HẾT HẠN"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                        <div>
                          Số Serial: <b className="font-mono text-slate-900">{w.serialNumber}</b>
                        </div>
                        <div>
                          Mã phiếu BH: <b className="font-mono text-blue-700">{w.warrantyCode}</b>
                        </div>
                        <div>
                          Chủ sở hữu: <b className="text-slate-900">{w.customerName}</b>
                        </div>
                        <div>
                          SĐT kích hoạt: <b className="font-mono">{w.customerPhone}</b>
                        </div>
                        <div>
                          Ngày kích hoạt:{" "}
                          <b>{new Date(w.activatedAt).toLocaleDateString("vi-VN")}</b>
                        </div>
                        <div>
                          Ngày hết hạn:{" "}
                          <b>{new Date(w.expiresAt).toLocaleDateString("vi-VN")}</b>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          Còn lại {w.daysRemaining} ngày ({w.durationMonths} tháng)
                        </span>
                        <button
                          type="button"
                          onClick={() => setClaimSerial(w.serialNumber)}
                          className="text-[#d70018] font-bold hover:underline"
                        >
                          Báo lỗi / Sửa chữa →
                        </button>
                      </div>

                      {w.claims && w.claims.length > 0 && (
                        <div className="bg-white border border-slate-200 rounded p-3 space-y-2">
                          <div className="font-bold text-[11px] text-slate-800">
                            Lịch sử yêu cầu sửa chữa ({w.claims.length}):
                          </div>
                          {w.claims.map((cl) => (
                            <div
                              key={cl.id}
                              className="text-[11px] border-t border-slate-100 pt-1.5 space-y-0.5"
                            >
                              <div className="flex justify-between font-semibold">
                                <span className="font-mono text-blue-700">{cl.claimCode}</span>
                                <span className="text-amber-700">{cl.status}</span>
                              </div>
                              <div className="text-slate-600">{cl.issueDesc}</div>
                              {cl.technicianNote && (
                                <div className="text-emerald-700 italic">
                                  Kỹ thuật: {cl.technicianNote}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {myWarranties.length > 0 && (
              <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
                <h3 className="font-bold text-sm text-slate-900">
                  Thiết bị bảo hành thuộc tài khoản của bạn ({myWarranties.length})
                </h3>
                <div className="space-y-2">
                  {myWarranties.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        setQuery(item.serialNumber);
                        performSearch(item.serialNumber);
                      }}
                      className="w-full text-left p-3 rounded border border-slate-200 hover:border-[#d70018] flex items-center justify-between transition"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{item.productName}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {item.serialNumber} · Còn {item.daysRemaining} ngày
                        </div>
                      </div>
                      <span className="text-[#d70018] font-bold">Xem →</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Submit Repair Claim */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#d70018]" />
                  Gửi yêu cầu Bảo hành / Sửa chữa
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Phiếu yêu cầu được ghi nhận trực tiếp tới bộ phận kỹ thuật và theo dõi trạng thái online.
                </p>
              </div>

              <form onSubmit={handleSubmitClaim} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mã Serial hoặc Mã Bảo hành <span className="text-[#d70018]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={claimSerial}
                    onChange={(e) => setClaimSerial(e.target.value)}
                    placeholder="VD: SN-88921-T9"
                    className="w-full border border-slate-300 rounded px-3 py-2 font-mono focus:border-[#d70018] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Số điện thoại liên hệ <span className="text-[#d70018]">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={claimPhone}
                    onChange={(e) => setClaimPhone(e.target.value)}
                    placeholder="VD: 0982175968"
                    className="w-full border border-slate-300 rounded px-3 py-2 focus:border-[#d70018] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mô tả tình trạng lỗi thiết bị <span className="text-[#d70018]">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={claimIssue}
                    onChange={(e) => setClaimIssue(e.target.value)}
                    placeholder="Mô tả chi tiết hiện tượng gặp phải (tối thiểu 10 ký tự)..."
                    className="w-full border border-slate-300 rounded px-3 py-2 focus:border-[#d70018] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="w-full py-2.5 bg-[#d70018] hover:bg-[#b30014] disabled:opacity-60 text-white font-bold rounded transition flex items-center justify-center gap-2"
                >
                  {submittingClaim && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Gửi yêu cầu bảo hành</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function TraCuuBaoHanhPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f4f6f8] text-xs text-slate-500">
          Đang tải cổng tra cứu bảo hành...
        </div>
      }
    >
      <WarrantyLookupContent />
    </Suspense>
  );
}
