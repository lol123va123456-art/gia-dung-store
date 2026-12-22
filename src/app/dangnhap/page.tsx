"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  MessageSquareText,
  Phone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  User,
} from "lucide-react";

interface SessionUser {
  phone: string;
  name: string;
  role: "customer" | "admin";
  verifiedAt: string;
}

interface ProviderSummary {
  provider: string;
  isRealDelivery: boolean;
  label: string;
  description: string;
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

export default function OtpLoginPage() {
  const router = useRouter();

  const [step, setStep] = useState<"PHONE" | "OTP">("PHONE");
  const [phoneInput, setPhoneInput] = useState("");
  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [providerInfo, setProviderInfo] = useState<ProviderSummary | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [redirectTo, setRedirectTo] = useState("/");

  useEffect(() => {
    const safeNext = getSafeRedirectTarget();
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setRedirectTo(safeNext);
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
        }
        if (data?.smsProvider) {
          setProviderInfo(data.smsProvider);
        }
      })
      .catch(() => {
        // Bỏ qua lỗi mạng khi kiểm tra session ban đầu
      })
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const requestOtp = async (targetPhone: string) => {
    const clean = normalizeClientPhone(targetPhone);
    if (!isValidVnPhoneClient(clean)) {
      setError("Số điện thoại chưa đúng định dạng di động Việt Nam (VD: 0982175968 hoặc +84982175968).");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: clean }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        if (typeof data.waitSeconds === "number" && data.waitSeconds > 0) {
          setCountdown(data.waitSeconds);
          setNormalizedPhone(clean);
          setStep("OTP");
        }
        setError(data.message || "Không thể gửi mã OTP. Vui lòng thử lại.");
        return;
      }

      setNormalizedPhone(data.phone || clean);
      setStep("OTP");
      setOtp("");
      setCountdown(data.cooldownSeconds || 60);
      setDemoOtp(data.demoOtp || null);
      setSuccessMsg(data.message);
    } catch {
      setError("Mất kết nối máy chủ khi gửi mã OTP. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await requestOtp(phoneInput);
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otp.replace(/\D/g, "");
    if (cleanOtp.length !== 6) {
      setError("Vui lòng nhập đủ 6 chữ số OTP.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalizedPhone,
          otp: cleanOtp,
          name: nameInput.trim() || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || "Mã OTP không đúng hoặc đã hết hạn.");
        return;
      }

      setCurrentUser(data.user);
      setSuccessMsg(data.message || "Đăng nhập thành công!");
      setDemoOtp(null);

      setTimeout(() => {
        router.push(redirectTo);
        router.refresh();
      }, 900);
    } catch {
      setError("Không thể kết nối máy chủ để xác thực OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setStep("PHONE");
      setOtp("");
      setSuccessMsg("Đã đăng xuất khỏi phiên hiện tại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-[#1e293b] flex flex-col">
      {/* Header gọn đồng bộ với hệ thống */}
      <header className="bg-[#101828] text-white border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded bg-[#d70018] flex items-center justify-center text-white font-black text-sm">
              GD
            </div>
            <div>
              <div className="text-sm font-black tracking-tight">
                dogiadungdepnhat<span className="text-[#d70018]">.com</span>
              </div>
              <div className="text-[10px] text-slate-400">Đăng nhập & Kích hoạt Bảo hành Điện tử</div>
            </div>
          </Link>

          <Link
            href="/"
            className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại cửa hàng
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-md space-y-4">
          {/* Trạng thái cổng SMS hiện tại */}
          {providerInfo && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-start gap-2.5 ${
                providerInfo.isRealDelivery
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              <MessageSquareText className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">{providerInfo.label}</div>
                <div className="text-[11px] opacity-85 mt-0.5">{providerInfo.description}</div>
              </div>
            </div>
          )}

          {/* Thẻ chính */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
            {checkingSession ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
                <Loader2 className="w-6 h-6 animate-spin text-[#d70018]" />
                <span>Đang kiểm tra phiên đăng nhập...</span>
              </div>
            ) : currentUser ? (
              <div className="space-y-5 text-center">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {currentUser.role === "admin" ? "Quản trị viên" : "Khách hàng đã xác thực SĐT"}
                  </span>
                  <h1 className="text-lg font-black text-slate-900 mt-2">{currentUser.name}</h1>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono">{currentUser.phone}</p>
                </div>

                {successMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-medium">
                    {successMsg}
                  </div>
                )}

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-left text-[11px] text-slate-600 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#d70018]" />
                    Quyền lợi tài khoản SĐT
                  </div>
                  <p>
                    • Tự động gắn SĐT khi thanh toán VietQR và tra cứu bảo hành điện tử e-Warranty.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href={redirectTo}
                    className="py-2.5 px-3 bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5"
                  >
                    <span>Vào cửa hàng</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loading}
                    className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="text-center mb-6">
                  <div className="w-12 h-12 rounded-full bg-rose-50 text-[#d70018] border border-rose-100 flex items-center justify-center mx-auto mb-3">
                    {step === "PHONE" ? <Smartphone className="w-6 h-6" /> : <KeyRound className="w-6 h-6" />}
                  </div>
                  <h1 className="text-xl font-black text-slate-900">
                    {step === "PHONE" ? "Đăng nhập bằng Số điện thoại" : "Nhập mã xác thực OTP"}
                  </h1>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {step === "PHONE"
                      ? "Nhận mã OTP 6 chữ số để đăng nhập nhanh và kích hoạt bảo hành điện tử."
                      : `Mã OTP có hiệu lực 5 phút cho số điện thoại ${normalizedPhone}.`}
                  </p>
                </div>

                {error && (
                  <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-medium">
                    {error}
                  </div>
                )}

                {successMsg && (
                  <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {demoOtp && step === "OTP" && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">Mã OTP Demo (Chưa bật SMS thật):</span>
                      <span className="font-mono text-base font-black tracking-widest text-blue-700">
                        {demoOtp}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtp(demoOtp)}
                      className="w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded text-[11px] transition"
                    >
                      Điền nhanh mã {demoOtp}
                    </button>
                  </div>
                )}

                {step === "PHONE" ? (
                  <form onSubmit={handleSendSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Số điện thoại di động <span className="text-[#d70018]">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs font-bold text-slate-500 border-r border-slate-200 pr-2.5 flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-[#d70018]" />
                          +84
                        </span>
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          required
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder="0982 175 968"
                          className="w-full pl-20 pr-3.5 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 focus:outline-none focus:border-[#d70018] focus:ring-2 focus:ring-rose-500/20"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Hỗ trợ đầu số Viettel, VinaPhone, MobiFone, Vietnamobile (03, 05, 07, 08, 09).
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Tên hiển thị (tùy chọn)
                      </label>
                      <div className="relative flex items-center">
                        <User className="w-4 h-4 text-slate-400 absolute left-3" />
                        <input
                          type="text"
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder="VD: Nguyễn Văn Minh"
                          className="w-full pl-9 pr-3.5 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#d70018]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-[#d70018] hover:bg-[#b30014] text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-60 shadow-xs"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang gửi mã OTP...</span>
                        </>
                      ) : (
                        <>
                          <span>Tiếp tục nhận mã OTP</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifySubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nhập mã OTP 6 chữ số
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        autoFocus
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        placeholder="••••••"
                        className="w-full text-center tracking-[0.55em] text-2xl font-black py-3 rounded-lg border border-slate-300 focus:outline-none focus:border-[#d70018] focus:ring-2 focus:ring-rose-500/20"
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <button
                        type="button"
                        onClick={() => {
                          setStep("PHONE");
                          setOtp("");
                          setError(null);
                          setSuccessMsg(null);
                          setDemoOtp(null);
                        }}
                        className="hover:text-[#d70018] underline font-medium"
                      >
                        Đổi số khác ({normalizedPhone})
                      </button>

                      {countdown > 0 ? (
                        <span className="font-mono text-[11px]">Gửi lại sau {countdown}s</span>
                      ) : (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => requestOtp(normalizedPhone)}
                          className="text-[#d70018] font-bold hover:underline flex items-center gap-1 disabled:opacity-50"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Gửi lại mã</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading || otp.length !== 6}
                      className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-60 shadow-xs"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang xác thực...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Xác nhận & Đăng nhập</span>
                        </>
                      )}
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
