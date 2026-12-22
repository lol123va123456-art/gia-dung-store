"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Download,
  Loader2,
  Package,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import type { OrderDTO, WarrantyClaimDTO, WarrantyDTO } from "@/src/lib/types";

interface OverviewResponse {
  success: boolean;
  kpis: {
    totalRevenue: number;
    paidRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    shippingOrders: number;
    completedOrders: number;
    totalWarranties: number;
    activeWarranties: number;
    repairingWarranties: number;
    openClaims: number;
    totalProducts: number;
    totalStock: number;
    lowStockCount: number;
    customerCount: number;
  };
  lowStockProducts: Array<{ id: number; name: string; model: string; stock: number }>;
  recentOrders: OrderDTO[];
  recentWarranties: WarrantyDTO[];
  recentClaims: WarrantyClaimDTO[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (json?.success) setData(json);
      })
      .finally(() => setLoading(false));
  }, []);

  const exportCsvReport = () => {
    if (!data) return;
    const rows = [
      ["Ma Don", "Khach Hang", "SDT", "Thanh Toan", "Trang Thai", "Tong Tien", "Ngay Tao"],
      ...data.recentOrders.map((o) => [
        o.orderCode,
        o.customerName,
        o.customerPhone,
        `${o.paymentMethod} (${o.paymentStatus})`,
        o.orderStatus,
        String(o.totalAmount),
        new Date(o.createdAt).toLocaleString("vi-VN"),
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bao-cao-giadungviet-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Đã xuất báo cáo CSV từ dữ liệu thật!");
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-[#d70018]" />
        <span>Đang tổng hợp số liệu từ SQLite Database...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-8 text-center text-xs text-rose-600">
        Không thể tải dữ liệu thống kê quản trị.
      </div>
    );
  }

  const { kpis } = data;

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-[#d70018] uppercase bg-rose-50 px-2 py-0.5 rounded">
            Số liệu thời gian thực (SQLite / Prisma)
          </span>
          <h1 className="text-xl font-black text-slate-900 mt-1">
            Tổng quan Kinh doanh & Bảo hành Điện tử
          </h1>
          <p className="text-xs text-slate-500">
            Đồ án tốt nghiệp · Sinh viên thực hiện: <b>Tăng Lê Duy Long</b>
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsvReport}
          className="px-4 py-2 bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold rounded flex items-center gap-1.5 transition"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Xuất báo cáo CSV</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
            <span>Tổng doanh thu</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {kpis.totalRevenue.toLocaleString("vi-VN")}₫
          </div>
          <div className="text-[11px] text-emerald-600 font-bold mt-2">
            Đã thanh toán: {kpis.paidRevenue.toLocaleString("vi-VN")}₫
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
            <span>Đơn hàng trực tuyến</span>
            <ShoppingBag className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-blue-600 mt-1">{kpis.totalOrders} đơn</div>
          <div className="text-[11px] text-slate-500 mt-2">
            {kpis.pendingOrders} chờ xác nhận · {kpis.shippingOrders} đang giao
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
            <span>Bảo hành điện tử</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-1">
            {kpis.totalWarranties} thiết bị
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            {kpis.activeWarranties} còn hạn · {kpis.openClaims} phiếu sửa chữa mở
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
            <span>Tồn kho sản phẩm</span>
            <Package className="w-4 h-4 text-slate-700" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {kpis.totalStock} chiếc
          </div>
          <div className="text-[11px] text-rose-600 font-bold mt-2">
            {kpis.lowStockCount} mẫu tồn kho thấp (≤ 10)
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="xl:col-span-2 bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900">Đơn hàng gần nhất</h2>
            <Link
              href="/admin/quan-ly-don-hang"
              className="text-xs font-bold text-[#d70018] hover:underline"
            >
              Quản lý tất cả →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Mã đơn</th>
                  <th className="py-2.5 px-4">Khách hàng</th>
                  <th className="py-2.5 px-4">Thanh toán</th>
                  <th className="py-2.5 px-4">Tổng tiền</th>
                  <th className="py-2.5 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-bold text-blue-700">
                      #{o.orderCode}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-slate-900">{o.customerName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{o.customerPhone}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold">
                        {o.paymentMethod} · {o.paymentStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-black text-[#d70018]">
                      {o.totalAmount.toLocaleString("vi-VN")}₫
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-bold">
                        {o.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low stock & recent warranties */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-sm text-slate-900">Bảo hành mới kích hoạt</h3>
              <Link
                href="/admin/quan-ly-bao-hanh"
                className="text-xs font-bold text-[#d70018] hover:underline"
              >
                Chi tiết →
              </Link>
            </div>
            <div className="space-y-2 text-xs">
              {data.recentWarranties.map((w) => (
                <div key={w.id} className="p-2.5 rounded border border-slate-100 bg-slate-50">
                  <div className="flex justify-between font-bold">
                    <span className="font-mono text-slate-900">{w.serialNumber}</span>
                    <span className="text-emerald-700">{w.daysRemaining} ngày</span>
                  </div>
                  <div className="text-[11px] text-slate-700 truncate mt-0.5">{w.productName}</div>
                  <div className="text-[10px] text-slate-400">
                    {w.customerName} · {w.customerPhone}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {data.lowStockProducts.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-2 text-xs">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Cảnh báo sắp hết hàng
              </div>
              {data.lowStockProducts.map((p) => (
                <div key={p.id} className="flex justify-between text-amber-800">
                  <span className="truncate">{p.name}</span>
                  <b className="shrink-0 ml-2">Còn {p.stock}</b>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
