"use client";

import React, { useEffect, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { OrderDTO } from "@/src/lib/types";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadOrders = async () => {
    try {
      const res = await fetch("/api/orders?scope=admin", { cache: "no-store" });
      const data = await res.json();
      if (data?.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const updateOrder = async (
    id: string,
    payload: { orderStatus?: string; paymentStatus?: string }
  ) => {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Không thể cập nhật đơn hàng.");
      return;
    }
    toast.success(data.message);
    await loadOrders();
  };

  const filtered =
    statusFilter === "ALL" ? orders : orders.filter((o) => o.orderStatus === statusFilter);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-black text-slate-900">Quản lý Đơn hàng & Thanh toán VietQR</h1>
          <p className="text-xs text-slate-500">
            Khi chuyển trạng thái sang <b>Đã thanh toán</b> hoặc <b>Hoàn thành</b>, hệ thống tự động cấp mã Bảo hành điện tử.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {["ALL", "PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"].map((st) => (
            <button
              type="button"
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded font-bold border transition ${
                statusFilter === st
                  ? "bg-[#d70018] text-white border-[#d70018]"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 flex justify-center text-xs text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#d70018]" />
            Đang tải đơn hàng...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Không có đơn hàng nào ở trạng thái {statusFilter}.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filtered.map((order) => (
              <div key={order.id} className="p-4 sm:p-5 text-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-blue-700">
                      #{order.orderCode}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-bold text-slate-900">{order.customerName}</span>
                    <span className="font-mono text-slate-500">({order.customerPhone})</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">
                      {order.paymentMethod} · {order.paymentStatus}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                      {order.orderStatus}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 rounded p-3 space-y-1">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-slate-700">
                      <span>
                        {item.productName} × <b>{item.quantity}</b>
                      </span>
                      <span className="font-bold">
                        {(item.unitPrice * item.quantity).toLocaleString("vi-VN")}₫
                      </span>
                    </div>
                  ))}
                  <div className="pt-1 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                    <span>
                      Địa chỉ: {order.shippingAddr}, {order.district}, {order.city}
                    </span>
                    <span className="text-[#d70018] text-sm">
                      {order.totalAmount.toLocaleString("vi-VN")}₫
                    </span>
                  </div>
                </div>

                {order.warranties && order.warranties.length > 0 && (
                  <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      Đã cấp Serial BH: {order.warranties.map((w) => w.serialNumber).join(", ")}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 justify-end">
                  {order.paymentStatus !== "PAID" && order.orderStatus !== "CANCELLED" && (
                    <button
                      type="button"
                      onClick={() => updateOrder(order.id, { paymentStatus: "PAID" })}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold text-[11px]"
                    >
                      Xác nhận đã thu tiền
                    </button>
                  )}
                  {order.orderStatus === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => updateOrder(order.id, { orderStatus: "CONFIRMED" })}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded font-bold text-[11px]"
                    >
                      Duyệt đơn
                    </button>
                  )}
                  {order.orderStatus === "CONFIRMED" && (
                    <button
                      type="button"
                      onClick={() => updateOrder(order.id, { orderStatus: "SHIPPING" })}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold text-[11px]"
                    >
                      Giao vận chuyển
                    </button>
                  )}
                  {(order.orderStatus === "CONFIRMED" || order.orderStatus === "SHIPPING") && (
                    <button
                      type="button"
                      onClick={() =>
                        updateOrder(order.id, { orderStatus: "COMPLETED", paymentStatus: "PAID" })
                      }
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px]"
                    >
                      Hoàn thành & Kích hoạt BH
                    </button>
                  )}
                  {order.orderStatus !== "COMPLETED" && order.orderStatus !== "CANCELLED" && (
                    <button
                      type="button"
                      onClick={() => updateOrder(order.id, { orderStatus: "CANCELLED" })}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-bold text-[11px]"
                    >
                      Hủy đơn
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
