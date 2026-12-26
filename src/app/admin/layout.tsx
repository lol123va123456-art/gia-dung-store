"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  KeyRound,
  Loader2,
  LogOut,
  Package,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Warehouse,
} from "lucide-react";
import type { SessionUser } from "@/src/lib/types";

const ADMIN_NAV = [
  { href: "/admin", label: "Tổng quan hệ thống", icon: BarChart3 },
  { href: "/admin/quan-ly-san-pham", label: "Quản lý Sản phẩm", icon: Package },
  { href: "/admin/quan-ly-kho", label: "Quản lý Kho hàng", icon: Warehouse },
  { href: "/admin/quan-ly-don-hang", label: "Quản lý Đơn hàng", icon: ShoppingBag },
  { href: "/admin/quan-ly-bao-hanh", label: "Quản lý Bảo hành", icon: ShieldCheck },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/dangnhap?next=/admin");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f6f8] flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-[#d70018]" />
        <span>Đang xác thực quyền Quản trị viên...</span>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#f4f6f8] flex items-center justify-center p-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm max-w-md w-full p-6 sm:p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-[#d70018] border border-rose-200 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <h1 className="text-lg font-black text-slate-900">
            Khu vực giới hạn quyền Quản trị viên
          </h1>

          {user ? (
            <p className="text-xs text-slate-600 leading-relaxed">
              Bạn đang đăng nhập bằng số điện thoại <b className="font-mono">{user.phone}</b> (vai trò:{" "}
              <b>Khách hàng</b>). Vui lòng đăng xuất và đăng nhập bằng SĐT Quản trị viên để truy cập.
            </p>
          ) : (
            <p className="text-xs text-slate-600 leading-relaxed">
              Vui lòng xác thực OTP bằng số điện thoại Quản trị viên đã cấu hình trong{" "}
              <code className="bg-slate-100 px-1.5 py-0.5 rounded">ADMIN_PHONES</code>.
            </p>
          )}

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-left text-[11px] text-amber-900 space-y-1">
            <div className="font-bold">Thông tin tài khoản Admin mặc định (Demo Đồ án):</div>
            <div>
              SĐT Quản trị: <b className="font-mono">0982175968</b> (Tăng Lê Duy Long)
            </div>
            <div>Chế độ OTP hiện tại sẽ hiển thị mã test ngay trên màn hình đăng nhập.</div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Link
              href="/dangnhap?next=/admin"
              className="flex-1 py-2.5 px-4 bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{user ? "Đổi tài khoản Admin" : "Đăng nhập OTP Admin"}</span>
            </Link>
            <Link
              href="/"
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Về cửa hàng</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f4f6f8]">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#101828] text-white shrink-0 flex flex-col">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between lg:block">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-[#d70018] flex items-center justify-center font-black text-sm">
              GD
            </div>
            <div>
              <div className="font-black text-sm tracking-tight">
                GIADUNG<span className="text-[#d70018]">VIET</span>
              </div>
              <div className="text-[10px] text-slate-400">Admin Management Portal</div>
            </div>
          </Link>
        </div>

        <nav className="p-3 space-y-1 flex-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                  active
                    ? "bg-[#d70018] text-white shadow-xs"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3 text-xs">
          <div className="bg-slate-800/70 rounded-lg p-2.5">
            <div className="font-bold text-white truncate">{user.name}</div>
            <div className="text-[10px] font-mono text-emerald-400">{user.phone} · ADMIN</div>
          </div>

          <div className="flex gap-2">
            <Link
              href="/"
              className="flex-1 py-2 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-semibold flex items-center justify-center gap-1 transition"
            >
              <ArrowLeft className="w-3 h-3" />
              Cửa hàng
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="py-2 px-3 bg-slate-800 hover:bg-rose-700 text-slate-200 rounded text-[11px] font-semibold flex items-center justify-center gap-1 transition"
            >
              <LogOut className="w-3 h-3" />
              Thoát
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">{children}</main>
    </div>
  );
}
