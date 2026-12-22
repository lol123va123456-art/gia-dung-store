"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, QrCode, ShoppingCart, Trash2 } from "lucide-react";
import { useStore } from "@/src/lib/store";
import { useIsMounted } from "@/src/lib/use-mounted";

export default function CartDrawer() {
  const { cart, isCartDrawerOpen, setCartDrawerOpen, updateCartQty, removeFromCart } = useStore();
  const mounted = useIsMounted();

  if (!mounted || !isCartDrawerOpen) return null;

  const totalCount = cart.reduce((s, item) => s + item.quantity, 0);
  const totalAmount = cart.reduce((s, item) => s + item.price * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        onClick={() => setCartDrawerOpen(false)}
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
      />
      <div className="relative ml-auto w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Giỏ hàng của bạn</h3>
            <span className="text-xs text-slate-500">{totalCount} sản phẩm đã chọn</span>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="w-7 h-7 rounded-full bg-white text-slate-500 hover:text-slate-900 flex items-center justify-center text-xs border border-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
              <ShoppingCart className="w-12 h-12 stroke-1 mb-2 text-slate-300" />
              <div className="font-bold text-slate-700 text-sm">Giỏ hàng chưa có sản phẩm nào</div>
              <div className="text-xs text-slate-400 mt-1">
                Chọn sản phẩm gia dụng để nhận ưu đãi bảo hành 24 tháng
              </div>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 p-3 rounded border border-slate-200 bg-white items-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-14 h-14 object-contain rounded bg-slate-50 p-1 shrink-0"
                />
                <div className="flex-1 min-w-0 text-xs">
                  <Link
                    href={`/sanpham/${item.id}`}
                    onClick={() => setCartDrawerOpen(false)}
                    className="font-bold text-slate-900 truncate block hover:text-[#d70018]"
                  >
                    {item.name}
                  </Link>
                  <div className="text-[10px] text-slate-400">
                    {item.brand} · {item.model}
                  </div>
                  <div className="font-black text-[#d70018] mt-0.5">
                    {(item.price * item.quantity).toLocaleString("vi-VN")}₫
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-slate-50 p-1 rounded border border-slate-200">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.id, -1)}
                    className="w-5 h-5 flex items-center justify-center text-xs text-slate-600 hover:bg-white rounded"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.id, 1)}
                    className="w-5 h-5 flex items-center justify-center text-xs text-slate-600 hover:bg-white rounded"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.id)}
                  className="text-slate-400 hover:text-rose-600 p-1 text-xs"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2.5">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-600 font-medium">Tạm tính:</span>
              <span className="font-black text-base text-[#d70018]">
                {totalAmount.toLocaleString("vi-VN")}₫
              </span>
            </div>
            <Link
              href="/thanhtoan"
              onClick={() => setCartDrawerOpen(false)}
              className="w-full py-3 bg-[#d70018] hover:bg-[#b30014] text-white font-bold text-xs rounded transition flex items-center justify-center gap-2 shadow-xs"
            >
              <QrCode className="w-4 h-4" />
              <span>Thanh toán VietQR / Đặt hàng</span>
            </Link>
            <Link
              href="/giohang"
              onClick={() => setCartDrawerOpen(false)}
              className="w-full py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded transition flex items-center justify-center gap-1"
            >
              <span>Xem trang giỏ hàng chi tiết</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
