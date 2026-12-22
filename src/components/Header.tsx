"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  MapPin,
  PhoneCall,
  Scale,
  Search,
  ShieldCheck,
  ShoppingCart,
  User as UserIcon,
  Wrench,
  X,
} from "lucide-react";
import { useStore } from "@/src/lib/store";
import { useIsMounted } from "@/src/lib/use-mounted";
import type { SessionUser } from "@/src/lib/types";

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  activeCategory?: string;
  onCategorySelect?: (cat: string) => void;
  onOpenCompare?: () => void;
}

const CITIES = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Cần Thơ",
  "Bình Dương",
  "Đồng Nai",
  "Hải Phòng",
];

const NAV_ITEMS = [
  { id: "all", label: "Tất cả sản phẩm", href: "/sanpham" },
  { id: "noichien", label: "Nồi chiên không dầu", href: "/sanpham?cat=noichien" },
  { id: "robot", label: "Robot hút bụi lau nhà", href: "/sanpham?cat=robot" },
  { id: "bep", label: "Bếp từ & Nồi cơm", href: "/sanpham?cat=bep" },
  { id: "loc", label: "Máy lọc nước & Không khí", href: "/sanpham?cat=loc" },
  { id: "giat", label: "Máy giặt sấy Inverter", href: "/sanpham?cat=giat" },
];

export default function Header({
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategorySelect,
  onOpenCompare,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { cart, compareList, selectedCity, setSelectedCity, setCartDrawerOpen } = useStore();

  const mounted = useIsMounted();
  const [localSearch, setLocalSearch] = useState(searchQuery || "");
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setAuthUser(data.user);
        } else {
          setAuthUser(null);
        }
      })
      .catch(() => {
        // Offline safe
      });
  }, [pathname]);

  const effectiveSearch = searchQuery !== undefined ? searchQuery : localSearch;
  const totalCartCount = mounted ? cart.reduce((s, item) => s + item.quantity, 0) : 0;
  const compareCount = mounted ? compareList.length : 0;

  const handleSearchInput = (val: string) => {
    setLocalSearch(val);
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(effectiveSearch);
    } else {
      const q = effectiveSearch.trim();
      router.push(q ? `/sanpham?q=${encodeURIComponent(q)}` : "/sanpham");
    }
  };

  const handleQuickKeyword = (kw: string) => {
    setLocalSearch(kw);
    if (onSearchChange) {
      onSearchChange(kw);
    } else {
      router.push(`/sanpham?q=${encodeURIComponent(kw)}`);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setAuthUser(null);
      router.refresh();
    } catch {
      // Ignore network error
    }
  };

  return (
    <>
      {/* TOP UTILITY BAR */}
      <div className="bg-[#101828] text-white/80 text-[11px] py-1.5 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-slate-300 font-medium">
              <PhoneCall className="w-3.5 h-3.5 text-rose-500" />
              Tổng đài bán hàng: <b className="text-white">1800.6868</b> (Miễn phí 8:00 - 21:30)
            </span>
            <span className="hidden md:inline text-slate-600">|</span>
            <span className="hidden md:flex items-center gap-1 text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Bảo hành điện tử chính hãng 24 tháng toàn quốc
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/tra-cuu-bao-hanh"
              className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Tra cứu bảo hành online
            </Link>
            <span className="text-slate-600">|</span>
            <Link
              href="/giohang"
              className="text-slate-300 hover:text-white font-semibold hidden sm:inline transition"
            >
              Đơn hàng & Giỏ hàng
            </Link>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <Link
              href="/admin"
              className="bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition"
            >
              <Wrench className="w-3 h-3 text-amber-400" />
              Cổng Quản Trị
            </Link>
          </div>
        </div>
      </div>

      {/* MAIN HEADER */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 lg:gap-6">
          {/* Brand Logo */}
          <Link href="/" className="cursor-pointer shrink-0">
            <div className="flex items-center gap-1.5">
              <div className="w-9 h-9 rounded bg-[#d70018] flex items-center justify-center text-white font-black text-lg shadow-sm">
                GD
              </div>
              <div className="leading-none">
                <div className="text-lg font-black tracking-tight text-slate-900">
                  GIADUNG<span className="text-[#d70018]">VIET</span>
                </div>
                <div className="text-[9px] text-slate-400 font-semibold tracking-wider hidden sm:block">
                  HỆ THỐNG THIẾT BỊ GIA DỤNG CHÍNH HÃNG
                </div>
              </div>
            </div>
          </Link>

          {/* Delivery Location Selector */}
          <button
            type="button"
            onClick={() => setIsLocationModalOpen(true)}
            className="hidden xl:flex flex-col text-left text-xs bg-slate-50 hover:bg-slate-100 p-1.5 px-3 rounded-lg border border-slate-200 transition shrink-0"
          >
            <span className="text-[10px] text-slate-400">Giao hàng đến:</span>
            <span className="font-bold text-slate-800 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#d70018]" />
              {mounted ? selectedCity : "TP. Hồ Chí Minh"}
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </span>
          </button>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-2xl relative">
            <div className="flex">
              <input
                type="text"
                value={effectiveSearch}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Tìm thiết bị gia dụng... (Philips, Ecovacs T9, Bếp từ)"
                className="w-full bg-slate-100 hover:bg-slate-50 focus:bg-white text-xs py-2.5 pl-9 pr-4 rounded-l-md border border-slate-200 focus:border-[#d70018] focus:outline-none transition"
              />
              <Search className="absolute left-3 top-3 text-slate-400 w-4 h-4 pointer-events-none" />
              <button
                type="submit"
                className="bg-[#d70018] hover:bg-[#b30014] text-white px-4 sm:px-5 rounded-r-md text-xs font-bold transition shrink-0"
              >
                Tìm kiếm
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2 mt-1.5 text-[11px] text-slate-400">
              <span className="font-semibold text-slate-500">Tìm nhiều:</span>
              {["Philips", "Ecovacs", "Kangaroo", "Bếp từ"].map((kw) => (
                <button
                  type="button"
                  key={kw}
                  onClick={() => handleQuickKeyword(kw)}
                  className="hover:text-[#d70018] transition"
                >
                  {kw}
                </button>
              ))}
            </div>
          </form>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {compareCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (onOpenCompare) onOpenCompare();
                  else router.push("/sanpham");
                }}
                className="px-3 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-md text-xs font-bold text-amber-900 flex items-center gap-1.5 transition"
              >
                <Scale className="w-4 h-4 text-amber-600" />
                <span className="hidden sm:inline">So sánh</span> ({compareCount})
              </button>
            )}

            {authUser ? (
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs">
                <Link
                  href={authUser.role === "admin" ? "/admin" : "/dangnhap"}
                  className="flex items-center gap-1.5 font-bold text-slate-800 hover:text-[#d70018] transition"
                >
                  <UserIcon className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="hidden md:inline max-w-[110px] truncate">{authUser.name}</span>
                  {authUser.role === "admin" && (
                    <span className="bg-rose-100 text-[#d70018] text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                      ADMIN
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/dangnhap"
                className="flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition"
              >
                <UserIcon className="w-4 h-4 text-[#d70018]" />
                <span className="hidden sm:inline">Đăng nhập OTP</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-md bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold transition shadow-xs"
            >
              <div className="relative">
                <ShoppingCart className="w-4 h-4" />
                {totalCartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-amber-400 text-slate-900 text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                    {totalCartCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline">Giỏ hàng</span>
            </button>
          </div>
        </div>

        {/* Category Navigation Bar */}
        <nav className="border-t border-slate-100 bg-white">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto no-sb text-xs font-semibold text-slate-700">
            <Link
              href="/"
              className={`px-3 py-2.5 whitespace-nowrap border-b-2 transition ${
                pathname === "/" && (!activeCategory || activeCategory === "all")
                  ? "border-[#d70018] text-[#d70018] font-bold"
                  : "border-transparent hover:text-[#d70018] hover:bg-slate-50"
              }`}
            >
              Trang chủ
            </Link>

            {NAV_ITEMS.map((item) => {
              const isActive = activeCategory === item.id;
              if (onCategorySelect) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCategorySelect(item.id)}
                    className={`px-3 py-2.5 whitespace-nowrap border-b-2 transition ${
                      isActive
                        ? "border-[#d70018] text-[#d70018] font-bold bg-rose-50/50"
                        : "border-transparent hover:text-[#d70018] hover:bg-slate-50"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              }
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`px-3 py-2.5 whitespace-nowrap border-b-2 transition ${
                    isActive
                      ? "border-[#d70018] text-[#d70018] font-bold bg-rose-50/50"
                      : "border-transparent hover:text-[#d70018] hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/tra-cuu-bao-hanh"
              className={`px-3 py-2.5 whitespace-nowrap border-b-2 transition ml-auto text-emerald-700 font-bold ${
                pathname === "/tra-cuu-bao-hanh"
                  ? "border-emerald-600 bg-emerald-50/60"
                  : "border-transparent hover:bg-emerald-50"
              }`}
            >
              Trung tâm Bảo hành
            </Link>
          </div>
        </nav>
      </header>

      {/* Location Selector Modal */}
      {isLocationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsLocationModalOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="relative bg-white rounded-lg shadow-2xl max-w-sm w-full p-5 z-10">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <MapPin className="w-4 h-4 text-[#d70018]" />
                Chọn tỉnh / thành phố nhận hàng
              </div>
              <button
                type="button"
                onClick={() => setIsLocationModalOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-3 grid grid-cols-1 gap-1.5 text-xs">
              {CITIES.map((city) => (
                <button
                  type="button"
                  key={city}
                  onClick={() => {
                    setSelectedCity(city);
                    setIsLocationModalOpen(false);
                  }}
                  className={`text-left px-3 py-2 rounded border transition flex items-center justify-between ${
                    selectedCity === city
                      ? "bg-rose-50 border-[#d70018] text-[#d70018] font-bold"
                      : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <span>{city}</span>
                  {selectedCity === city && <span>✓</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
