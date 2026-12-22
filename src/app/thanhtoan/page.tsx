"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  Loader2,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";
import { useStore } from "@/src/lib/store";
import { useIsMounted } from "@/src/lib/use-mounted";
import type { OrderDTO } from "@/src/lib/types";

export default function ThanhToanPage() {
  const { cart, selectedCity, clearCart } = useStore();
  const mounted = useIsMounted();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [cityOverride, setCityOverride] = useState<string | null>(null);
  const [district, setDistrict] = useState("Quận 1");
  const [shippingAddr, setShippingAddr] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"VIETQR" | "COD" | "INSTALLMENT">("VIETQR");

  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderDTO | null>(null);

  const city = cityOverride ?? selectedCity;

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCustomerPhone(data.user.phone || "");
          if (data.user.name && !data.user.name.startsWith("Khách hàng ")) {
            setCustomerName(data.user.name);
          }
        }
      })
      .catch(() => {
        // Offline safe
      });
  }, []);

  const subtotal = mounted ? cart.reduce((s, item) => s + item.price * item.quantity, 0) : 0;
  const shippingFee = subtotal === 0 ? 0 : subtotal >= 500000 || district === "Quận 1" ? 0 : 25000;
  const totalAmount = subtotal + shippingFee;
  const qrMemoCode = `GDSTORE${1000 + (totalAmount % 9000)}`;

  const submitOrder = async (markPaid: boolean) => {
    if (cart.length === 0) {
      toast.error("Giỏ hàng đang trống.");
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !shippingAddr.trim()) {
      toast.error("Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ giao hàng.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          city,
          district,
          shippingAddr,
          note,
          paymentMethod,
          markPaid,
          items: cart.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        toast.error(data.message || "Không thể tạo đơn hàng.");
        return;
      }

      setCreatedOrder(data.order);
      clearCart();
      toast.success(data.message || "Đặt hàng thành công!");
    } catch {
      toast.error("Lỗi kết nối máy chủ khi tạo đơn hàng.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8]">
      <Header />

      <main className="max-w-6xl w-full mx-auto px-4 py-6 flex-1">
        {createdOrder ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 max-w-2xl mx-auto shadow-xs space-y-5">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h1 className="text-xl font-black text-slate-900">
                {createdOrder.paymentStatus === "PAID"
                  ? "Thanh toán & Kích hoạt Bảo hành thành công!"
                  : "Đặt hàng thành công!"}
              </h1>
              <p className="text-xs text-slate-500">
                Mã đơn hàng của bạn:{" "}
                <b className="font-mono text-blue-700 text-sm">#{createdOrder.orderCode}</b>
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Người nhận:</span>
                <b className="text-slate-900">
                  {createdOrder.customerName} ({createdOrder.customerPhone})
                </b>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Địa chỉ:</span>
                <span className="text-slate-800 text-right">
                  {createdOrder.shippingAddr}, {createdOrder.district}, {createdOrder.city}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Thanh toán:</span>
                <b className="text-slate-900">
                  {createdOrder.paymentMethod} — {createdOrder.paymentStatus}
                </b>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <span className="font-bold">Tổng cộng:</span>
                <b className="text-[#d70018]">
                  {createdOrder.totalAmount.toLocaleString("vi-VN")}₫
                </b>
              </div>
            </div>

            {createdOrder.warranties && createdOrder.warranties.length > 0 && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-2 text-xs">
                <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Phiếu Bảo hành Điện tử e-Warranty đã tự động kích hoạt:
                </div>
                {createdOrder.warranties.map((w) => (
                  <div
                    key={w.id}
                    className="bg-white border border-emerald-200 rounded p-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{w.productName}</div>
                      <div className="font-mono text-[11px] text-emerald-700">
                        Serial: <b>{w.serialNumber}</b> · Mã BH: <b>{w.warrantyCode}</b> (
                        {w.durationMonths} tháng)
                      </div>
                    </div>
                    <Link
                      href={`/tra-cuu-bao-hanh?q=${encodeURIComponent(w.serialNumber)}`}
                      className="px-2.5 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold"
                    >
                      Xem thẻ BH
                    </Link>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-3 justify-center pt-2">
              <Link
                href="/giohang"
                className="px-5 py-2.5 bg-slate-900 text-white rounded text-xs font-bold"
              >
                Xem lịch sử đơn hàng
              </Link>
              <Link
                href="/sanpham"
                className="px-5 py-2.5 bg-[#d70018] text-white rounded text-xs font-bold"
              >
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        ) : !mounted ? (
          <div className="py-16 text-center text-xs text-slate-400">Đang chuẩn bị trang thanh toán...</div>
        ) : cart.length === 0 ? (
          <div className="bg-white rounded-lg border border-slate-200 p-12 text-center space-y-3 max-w-lg mx-auto">
            <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto stroke-1" />
            <h1 className="font-bold text-base text-slate-800">Giỏ hàng trống</h1>
            <p className="text-xs text-slate-500">
              Vui lòng chọn ít nhất 1 thiết bị gia dụng trước khi tiến hành thanh toán.
            </p>
            <Link
              href="/sanpham"
              className="inline-block px-5 py-2.5 bg-[#d70018] text-white rounded text-xs font-bold"
            >
              Xem sản phẩm ngay
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Customer Form */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-lg border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                <h1 className="font-black text-base text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Truck className="w-4 h-4 text-[#d70018]" />
                  Thông tin giao hàng & Kích hoạt bảo hành
                </h1>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Họ và tên người nhận <span className="text-[#d70018]">*</span>
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="VD: Nguyễn Văn Minh"
                      className="w-full border border-slate-300 rounded px-3 py-2 focus:border-[#d70018] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Số điện thoại (gắn bảo hành) <span className="text-[#d70018]">*</span>
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="VD: 0982175968"
                      className="w-full border border-slate-300 rounded px-3 py-2 focus:border-[#d70018] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tỉnh / Thành phố</label>
                    <select
                      value={city}
                      onChange={(e) => setCityOverride(e.target.value)}
                      className="w-full border border-slate-300 rounded px-3 py-2 bg-white"
                    >
                      <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                      <option value="Hà Nội">Hà Nội</option>
                      <option value="Đà Nẵng">Đà Nẵng</option>
                      <option value="Bình Dương">Bình Dương</option>
                      <option value="Cần Thơ">Cần Thơ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Quận / Huyện</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full border border-slate-300 rounded px-3 py-2 bg-white"
                    >
                      <option value="Quận 1">Quận 1 / Hoàn Kiếm (Giao 2H miễn phí)</option>
                      <option value="Quận 7">Quận 7 / Cầu Giấy</option>
                      <option value="Quận Bình Thạnh">Quận Bình Thạnh / Đống Đa</option>
                      <option value="Ngoại thành">Khu vực Huyện / Ngoại thành</option>
                    </select>
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block font-bold text-slate-700 mb-1">
                    Địa chỉ giao hàng chi tiết <span className="text-[#d70018]">*</span>
                  </label>
                  <input
                    type="text"
                    value={shippingAddr}
                    onChange={(e) => setShippingAddr(e.target.value)}
                    placeholder="Số nhà, tên đường, phường/xã..."
                    className="w-full border border-slate-300 rounded px-3 py-2 focus:border-[#d70018] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Email nhận hóa đơn (tùy chọn)
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="w-full border border-slate-300 rounded px-3 py-2 focus:border-[#d70018] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Ghi chú giao hàng</label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="VD: Giao giờ hành chính, gọi trước 30 phút"
                      className="w-full border border-slate-300 rounded px-3 py-2 focus:border-[#d70018] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Payment method */}
              <div className="bg-white rounded-lg border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3 text-xs">
                <h2 className="font-black text-sm text-slate-900">Phương thức thanh toán</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      id: "VIETQR" as const,
                      title: "VietQR VIB 24/7",
                      desc: "Kích hoạt BH tức thì",
                    },
                    {
                      id: "COD" as const,
                      title: "Tiền mặt (COD)",
                      desc: "Kiểm tra máy rồi trả tiền",
                    },
                    {
                      id: "INSTALLMENT" as const,
                      title: "Trả góp 0%",
                      desc: "Duyệt qua SĐT / CCCD",
                    },
                  ].map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setPaymentMethod(m.id)}
                      className={`p-3 rounded-lg border text-left transition ${
                        paymentMethod === m.id
                          ? "bg-rose-50 border-[#d70018] text-slate-900"
                          : "bg-white border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="font-bold text-xs">{m.title}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Summary & VietQR Box */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
                <h2 className="font-black text-sm text-slate-900 border-b border-slate-100 pb-2">
                  Đơn hàng ({cart.length} dòng sản phẩm)
                </h2>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between gap-2">
                      <span className="text-slate-700 truncate">
                        {item.name} × <b>{item.quantity}</b>
                      </span>
                      <span className="font-bold shrink-0">
                        {(item.price * item.quantity).toLocaleString("vi-VN")}₫
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="flex justify-between text-slate-500">
                    <span>Tạm tính:</span>
                    <span>{subtotal.toLocaleString("vi-VN")}₫</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Phí vận chuyển:</span>
                    <span className={shippingFee === 0 ? "text-emerald-600 font-bold" : ""}>
                      {shippingFee === 0 ? "Miễn phí" : `${shippingFee.toLocaleString("vi-VN")}₫`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-black pt-1 border-t border-slate-200">
                    <span>Tổng cộng:</span>
                    <span className="text-[#d70018] text-lg">
                      {totalAmount.toLocaleString("vi-VN")}₫
                    </span>
                  </div>
                </div>

                {paymentMethod === "VIETQR" ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center space-y-3">
                    <div className="flex items-center justify-center gap-1.5 font-bold text-blue-700">
                      <QrCode className="w-4 h-4" />
                      <span>Quét mã VietQR VIB Bank</span>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://api.vietqr.io/image/970406-382175968-compact2.jpg?amount=${totalAmount}&accountName=TANG%20LE%20DUY%20LONG&addInfo=${qrMemoCode}`}
                      alt="VietQR VIB"
                      className="w-44 h-44 mx-auto object-contain rounded border border-slate-200 bg-white p-1"
                    />
                    <div className="text-left text-[11px] bg-white p-2.5 rounded border border-slate-200 space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Ngân hàng:</span>
                        <b>VIB (Quốc Tế)</b>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">STK:</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText("382175968");
                            toast.info("Đã sao chép STK 382175968");
                          }}
                          className="font-mono font-bold text-blue-600 flex items-center gap-1"
                        >
                          382175968 <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Chủ TK:</span>
                        <b>TĂNG LÊ DUY LONG</b>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => submitOrder(true)}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-lg transition flex items-center justify-center gap-2"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>✓ Tôi đã chuyển khoản — Lưu đơn & Kích hoạt BH</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => submitOrder(false)}
                    className="w-full py-3 bg-[#d70018] hover:bg-[#b30014] disabled:opacity-60 text-white font-bold rounded-lg transition flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Xác nhận đặt hàng ({paymentMethod})</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
