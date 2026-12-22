"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Package,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";
import { useStore } from "@/src/lib/store";
import { useIsMounted } from "@/src/lib/use-mounted";
import type { OrderDTO } from "@/src/lib/types";

export default function GioHangPage() {
  const { cart, updateCartQty, removeFromCart, clearCart } = useStore();
  const mounted = useIsMounted();

  // Order history & lookup
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/orders", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {
        // Not logged in
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGuestLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim() || !lookupPhone.trim()) return;
    setOrdersLoading(true);
    setLookupMessage(null);
    try {
      const res = await fetch(
        `/api/orders?orderCode=${encodeURIComponent(lookupCode.trim())}&phone=${encodeURIComponent(
          lookupPhone.trim()
        )}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (data?.success && Array.isArray(data.orders) && data.orders.length > 0) {
        setOrders(data.orders);
      } else {
        setOrders([]);
        setLookupMessage("Không tìm thấy đơn hàng khớp với mã đơn và SĐT đã nhập.");
      }
    } finally {
      setOrdersLoading(false);
    }
  };

  const totalAmount = mounted ? cart.reduce((s, item) => s + item.price * item.quantity, 0) : 0;
  const freeShippingThreshold = 500000;
  const isFreeShipping = totalAmount >= freeShippingThreshold;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8]">
      <Header />

      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1 space-y-8">
        <div>
          <h1 className="text-xl font-black text-slate-900">Giỏ hàng & Theo dõi đơn hàng</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Giỏ hàng được tự động lưu trên trình duyệt của bạn. Miễn phí vận chuyển cho đơn từ 500.000₫.
          </p>
        </div>

        {/* Cart Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200 p-5 shadow-xs">
            {!mounted ? (
              <div className="py-12 text-center text-xs text-slate-400">Đang tải giỏ hàng...</div>
            ) : cart.length === 0 ? (
              <div className="py-14 text-center space-y-3">
                <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto stroke-1" />
                <div className="font-bold text-sm text-slate-800">Giỏ hàng của bạn đang trống</div>
                <Link
                  href="/sanpham"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#d70018] text-white text-xs font-bold rounded"
                >
                  <span>Khám phá sản phẩm ngay</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs font-bold text-slate-700">
                    Danh sách sản phẩm ({cart.reduce((s, i) => s + i.quantity, 0)} món)
                  </span>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs text-slate-400 hover:text-rose-600 transition"
                  >
                    Xóa toàn bộ
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex flex-wrap sm:flex-nowrap items-center gap-4"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 object-contain rounded bg-slate-50 border border-slate-200 p-1 shrink-0"
                      />
                      <div className="flex-1 min-w-0 text-xs">
                        <Link
                          href={`/sanpham/${item.id}`}
                          className="font-bold text-slate-900 hover:text-[#d70018] block truncate"
                        >
                          {item.name}
                        </Link>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {item.brand} · {item.model} · BH {item.specs.warrantyMonths}T
                        </div>
                        <div className="font-black text-[#d70018] mt-1">
                          {item.price.toLocaleString("vi-VN")}₫ / cái
                        </div>
                      </div>

                      <div className="flex items-center gap-1 bg-slate-50 p-1 rounded border border-slate-200">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          className="w-6 h-6 flex items-center justify-center text-xs font-bold text-slate-600 hover:bg-white rounded"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold w-6 text-center">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          className="w-6 h-6 flex items-center justify-center text-xs font-bold text-slate-600 hover:bg-white rounded"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right min-w-[100px]">
                        <div className="text-sm font-black text-slate-900">
                          {(item.price * item.quantity).toLocaleString("vi-VN")}₫
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-[11px] text-slate-400 hover:text-rose-600 inline-flex items-center gap-1 mt-0.5"
                        >
                          <Trash2 className="w-3 h-3" /> Xóa
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
              <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
                Tóm tắt đơn hàng
              </h2>

              <div className="space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính:</span>
                  <b className="text-slate-900">{totalAmount.toLocaleString("vi-VN")}₫</b>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Phí giao hàng dự kiến:</span>
                  <b className={isFreeShipping ? "text-emerald-600" : "text-slate-900"}>
                    {totalAmount === 0
                      ? "0₫"
                      : isFreeShipping
                      ? "Miễn phí"
                      : "25.000₫"}
                  </b>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm">
                <span className="font-bold text-slate-800">Tổng thanh toán:</span>
                <span className="text-xl font-black text-[#d70018]">
                  {(totalAmount + (totalAmount > 0 && !isFreeShipping ? 25000 : 0)).toLocaleString(
                    "vi-VN"
                  )}
                  ₫
                </span>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5 text-[11px] text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Tự động kích hoạt bảo hành điện tử sau khi thanh toán</span>
              </div>

              <Link
                href={cart.length > 0 ? "/thanhtoan" : "/sanpham"}
                className="w-full py-3 bg-[#d70018] hover:bg-[#b30014] text-white font-bold text-xs rounded transition flex items-center justify-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                <span>
                  {cart.length > 0 ? "Tiến hành đặt hàng & VietQR" : "Chọn thêm sản phẩm"}
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* Order History & Lookup Section */}
        <section className="bg-white rounded-lg border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-[#d70018]" />
                Lịch sử & Tra cứu đơn hàng đã đặt
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Đăng nhập OTP để tự động xem toàn bộ đơn hàng của bạn, hoặc nhập Mã đơn + SĐT để tra cứu nhanh.
              </p>
            </div>

            <form onSubmit={handleGuestLookup} className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Mã đơn (VD: GD-8921)"
                className="border border-slate-200 rounded px-3 py-1.5 font-mono text-xs w-40"
              />
              <input
                type="tel"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="SĐT (VD: 0982000142)"
                className="border border-slate-200 rounded px-3 py-1.5 text-xs w-40"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded flex items-center gap-1"
              >
                <Search className="w-3.5 h-3.5" />
                Tra cứu
              </button>
            </form>
          </div>

          {lookupMessage && (
            <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded p-3">
              {lookupMessage}
            </div>
          )}

          {ordersLoading ? (
            <div className="py-6 text-center text-xs text-slate-400">Đang tải đơn hàng...</div>
          ) : orders.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Chưa có đơn hàng nào được hiển thị. Hãy thử tra cứu mã <b className="font-mono">GD-8921</b> với SĐT <b className="font-mono">0982000142</b>.
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="border border-slate-200 rounded-lg p-4 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-700 text-sm">
                        #{order.orderCode}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-600">
                        {new Date(order.createdAt).toLocaleString("vi-VN")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">
                        {order.paymentMethod} ({order.paymentStatus})
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                        {order.orderStatus}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    {order.items.map((it) => (
                      <div key={it.id} className="flex justify-between text-slate-700">
                        <span>
                          {it.productName} × <b>{it.quantity}</b>
                        </span>
                        <span className="font-bold">
                          {(it.unitPrice * it.quantity).toLocaleString("vi-VN")}₫
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.warranties && order.warranties.length > 0 && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>
                          Mã bảo hành điện tử đã kích hoạt:{" "}
                          {order.warranties.map((w) => w.serialNumber).join(", ")}
                        </span>
                      </div>
                      <Link
                        href={`/tra-cuu-bao-hanh?q=${encodeURIComponent(
                          order.warranties[0].serialNumber
                        )}`}
                        className="text-emerald-700 font-bold underline"
                      >
                        Xem thẻ bảo hành →
                      </Link>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-1 font-bold">
                    <span className="text-slate-500">
                      Giao đến: {order.shippingAddr}, {order.district}, {order.city}
                    </span>
                    <span className="text-sm font-black text-[#d70018]">
                      Tổng: {order.totalAmount.toLocaleString("vi-VN")}₫
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
