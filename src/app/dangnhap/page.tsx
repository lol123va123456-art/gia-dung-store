"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";

interface SessionUser {
  phone: string;
  name: string;
  role: "customer" | "admin";
  verifiedAt: string;
}

function normalizeClientPhone(raw: string): string {
  let cleaned = raw.replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("+84")) {
    cleaned = "0" + cleaned.slice(3);
  } else if (cleaned.startsWith("84") && cleaned.length === 11) {
    cleaned = "0" + cleaned.slice(2);
  }
  return cleaned;
}

function isValidVnPhoneClient(phone: string): boolean {
  return /^0(3|5|7|8|9)\d{8}$/.test(normalizeClientPhone(phone));
}

function getSafeRedirectTarget(): string {
  if (typeof window === "undefined") return "/";
  const params = new URLSearchParams(window.location.search);
  const next = params.get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    return next;
  }
  return "/";
}

export default function AccountAuthPage() {
  const router = useRouter();

  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [phoneInput, setPhoneInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [redirectTo] = useState("/");

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {})
      .finally(() => setCheckingSession(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!isValidVnPhoneClient(phoneInput)) {
      setError("Số điện thoại chưa đúng định dạng di động Việt Nam (VD: 0982175968).");
      return;
    }
    if (!passwordInput) {
      setError("Vui lòng nhập mật khẩu.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalizeClientPhone(phoneInput),
          password: passwordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Đăng nhập thất bại.");
        return;
      }

      setCurrentUser(data.user);
      setSuccessMsg(data.message || "Đăng nhập thành công!");
      setTimeout(() => {
        const dest = getSafeRedirectTarget();
        router.push(dest);
        router.refresh();
      }, 600);
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (nameInput.trim().length < 2) {
      setError("Vui lòng nhập họ và tên (tối thiểu 2 ký tự).");
      return;
    }
    if (!isValidVnPhoneClient(phoneInput)) {
      setError("Số điện thoại chưa đúng định dạng di động Việt Nam (VD: 0982175968).");
      return;
    }
    if (passwordInput.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalizeClientPhone(phoneInput),
          name: nameInput.trim(),
          password: passwordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Đăng ký tài khoản thất bại.");
        return;
      }

      setCurrentUser(data.user);
      setSuccessMsg(data.message || "Đăng ký tài khoản thành công!");
      setTimeout(() => {
        const dest = getSafeRedirectTarget();
        router.push(dest);
        router.refresh();
      }, 600);
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setSuccessMsg("Đã đăng xuất khỏi tài khoản.");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setMode("LOGIN");
    setPhoneInput("0982175968");
    setPasswordInput("Admin@123");
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-[#d70018] text-white font-black flex items-center justify-center text-sm">
              GD
            </div>
            <div>
              <div className="font-black text-slate-900 text-sm leading-none">
                GiaDung<span className="text-[#d70018]">Viet.vn</span>
              </div>
              <div className="text-[10px] text-slate-500">Tài khoản khách hàng &amp; Quản trị viên</div>
            </div>
          </Link>

          <Link
            href="/"
            className="text-xs font-semibold text-slate-600 hover:text-[#d70018] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại cửa hàng</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-8">
        <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#d70018] text-white p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/90 mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Hệ thống tài khoản GiaDungViet.vn</span>
            </div>
            <h1 className="text-xl font-black">
              {currentUser
                ? "Thông tin tài khoản"
                : mode === "LOGIN"
                ? "Đăng nhập tài khoản"
                : "Đăng ký tài khoản mới"}
            </h1>
            <p className="text-xs text-white/85 mt-1">
              {currentUser
                ? "Bạn đang đăng nhập trên hệ thống."
                : "Sử dụng Số điện thoại và Mật khẩu để mua sắm, theo dõi đơn hàng & bảo hành."}
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {checkingSession ? (
              <div className="py-10 flex flex-col items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#d70018]" />
                <span>Đang kiểm tra phiên đăng nhập...</span>
              </div>
            ) : currentUser ? (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đã đăng nhập thành công</span>
                  </div>
                  <div className="text-xs text-slate-700">
                    Họ tên: <b>{currentUser.name}</b>
                  </div>
                  <div className="text-xs text-slate-700">
                    Số điện thoại: <b className="font-mono">{currentUser.phone}</b>
                  </div>
                  <div className="text-xs text-slate-700">
                    Vai trò:{" "}
                    <span className="inline-block px-2 py-0.5 rounded bg-white border border-emerald-300 font-bold text-emerald-800 text-[11px]">
                      {currentUser.role === "admin" ? "Quản trị viên (Admin)" : "Khách hàng"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {currentUser.role === "admin" && (
                    <Link
                      href="/admin"
                      className="w-full py-2.5 px-4 bg-[#101828] hover:bg-slate-800 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>Truy cập trang Quản trị (/admin)</span>
                    </Link>
                  )}
                  <Link
                    href={redirectTo}
                    className="w-full py-2.5 px-4 bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition"
                  >
                    <span>Tiếp tục mua sắm</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất tài khoản</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Mode Tabs */}
                <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("LOGIN");
                      setError(null);
                    }}
                    className={`py-2 text-xs font-bold rounded-md flex items-center justify-center gap-1.5 transition ${
                      mode === "LOGIN"
                        ? "bg-white text-[#d70018] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Đăng nhập</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("REGISTER");
                      setError(null);
                    }}
                    className={`py-2 text-xs font-bold rounded-md flex items-center justify-center gap-1.5 transition ${
                      mode === "REGISTER"
                        ? "bg-white text-[#d70018] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Đăng ký</span>
                  </button>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                    {error}
                  </div>
                )}

                {successMsg && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
                    {successMsg}
                  </div>
                )}

                {mode === "LOGIN" ? (
                  <form onSubmit={handleLogin} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Số điện thoại *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder="VD: 0982175968"
                          className="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#d70018]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mật khẩu *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Nhập mật khẩu của bạn"
                          className="w-full h-10 pl-9 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#d70018]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-[#d70018] hover:bg-[#b30014] disabled:opacity-60 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                      <span>Đăng nhập ngay</span>
                    </button>

                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1.5">
                      <div className="font-bold">Tài khoản Quản trị viên (Demo Đồ án):</div>
                      <div>
                        SĐT: <b className="font-mono">0982175968</b> · Mật khẩu:{" "}
                        <b className="font-mono">Admin@123</b>
                      </div>
                      <button
                        type="button"
                        onClick={fillDemoAdmin}
                        className="text-[#d70018] font-bold hover:underline"
                      >
                        Điền nhanh tài khoản Admin
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Họ và tên *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder="VD: Nguyễn Văn A"
                          className="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#d70018]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Số điện thoại (dùng để đăng nhập) *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder="VD: 0912345678"
                          className="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#d70018]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mật khẩu (tối thiểu 6 ký tự) *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={6}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Nhập mật khẩu"
                          className="w-full h-10 pl-9 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#d70018]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nhập lại mật khẩu *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={6}
                          value={confirmPasswordInput}
                          onChange={(e) => setConfirmPasswordInput(e.target.value)}
                          placeholder="Xác nhận lại mật khẩu"
                          className="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#d70018]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-[#d70018] hover:bg-[#b30014] disabled:opacity-60 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <UserPlus className="w-4 h-4" />
                      )}
                      <span>Đăng ký tài khoản &amp; Đăng nhập</span>
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
