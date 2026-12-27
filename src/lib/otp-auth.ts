import crypto from "node:crypto";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const COOKIE_NAMES = {
  challenge: "gd_otp_challenge",
  session: "gd_session",
} as const;

export interface SessionUser {
  phone: string;
  name: string;
  role: "customer" | "admin";
  verifiedAt: string;
}

interface OtpChallengePayload {
  jti: string;
  phone: string;
  otpHash: string;
  exp: number;
}

interface SessionPayload extends SessionUser {
  exp: number;
}

interface ChallengeRuntimeState {
  attempts: number;
  used: boolean;
  exp: number;
}

const globalForAuth = globalThis as typeof globalThis & {
  __gdAuthSecret?: string;
  __gdOtpChallenges?: Map<string, ChallengeRuntimeState>;
  __gdOtpCooldowns?: Map<string, number>;
};

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (configured && configured.trim().length >= 16) {
    return configured.trim();
  }
  if (!globalForAuth.__gdAuthSecret) {
    globalForAuth.__gdAuthSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForAuth.__gdAuthSecret;
}

function getChallengeStore(): Map<string, ChallengeRuntimeState> {
  if (!globalForAuth.__gdOtpChallenges) {
    globalForAuth.__gdOtpChallenges = new Map();
  }
  const now = Date.now();
  for (const [key, entry] of globalForAuth.__gdOtpChallenges.entries()) {
    if (entry.exp <= now) {
      globalForAuth.__gdOtpChallenges.delete(key);
    }
  }
  return globalForAuth.__gdOtpChallenges;
}

function getCooldownStore(): Map<string, number> {
  if (!globalForAuth.__gdOtpCooldowns) {
    globalForAuth.__gdOtpCooldowns = new Map();
  }
  const now = Date.now();
  for (const [phone, until] of globalForAuth.__gdOtpCooldowns.entries()) {
    if (until <= now) {
      globalForAuth.__gdOtpCooldowns.delete(phone);
    }
  }
  return globalForAuth.__gdOtpCooldowns;
}

/**
 * Chuẩn hóa số điện thoại di động Việt Nam về dạng 0xxxxxxxxx (10 chữ số).
 */
export function normalizeVnPhone(rawPhone: string): string {
  let cleaned = rawPhone.replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("+84")) {
    cleaned = "0" + cleaned.slice(3);
  } else if (cleaned.startsWith("84") && cleaned.length === 11) {
    cleaned = "0" + cleaned.slice(2);
  }
  return cleaned;
}

export function isValidVnPhone(normalizedPhone: string): boolean {
  return /^0(3|5|7|8|9)\d{8}$/.test(normalizedPhone);
}

export function toE164VnPhone(normalizedPhone: string): string {
  const clean = normalizeVnPhone(normalizedPhone);
  return clean.startsWith("0") ? `+84${clean.slice(1)}` : clean;
}

export function maskPhone(phone: string): string {
  const clean = normalizeVnPhone(phone);
  if (clean.length !== 10) return clean;
  return `${clean.slice(0, 4)}***${clean.slice(7)}`;
}

function signText(value: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(value)
    .digest("base64url");
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function encodeSignedToken<T extends { exp: number }>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signText(encoded);
  return `${encoded}.${sig}`;
}

function decodeSignedToken<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signText(encoded);
  if (!safeEqualText(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
    if (!parsed || typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function hashOtp(jti: string, phone: string, otp: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(`${jti}:${phone}:${otp}`)
    .digest("hex");
}

export function checkSendCooldown(phone: string): { allowed: boolean; waitSeconds: number } {
  const store = getCooldownStore();
  const until = store.get(phone);
  const now = Date.now();
  if (until && until > now) {
    return {
      allowed: false,
      waitSeconds: Math.ceil((until - now) / 1000),
    };
  }
  return { allowed: true, waitSeconds: 0 };
}

export function createOtpChallenge(phone: string) {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const jti = crypto.randomUUID();
  const exp = Date.now() + OTP_TTL_MS;
  const otpHash = hashOtp(jti, phone, otp);

  const challengeStore = getChallengeStore();
  challengeStore.set(jti, { attempts: 0, used: false, exp });

  const cooldownStore = getCooldownStore();
  cooldownStore.set(phone, Date.now() + RESEND_COOLDOWN_MS);

  const challengeToken = encodeSignedToken<OtpChallengePayload>({
    jti,
    phone,
    otpHash,
    exp,
  });

  return {
    otp,
    jti,
    challengeToken,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    cooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
  };
}

export function rollbackOtpChallenge(phone: string, jti: string): void {
  getCooldownStore().delete(phone);
  getChallengeStore().delete(jti);
}

export type VerifyOtpResult =
  | { ok: true; phone: string }
  | { ok: false; status: number; message: string; clearChallenge: boolean };

export function verifyOtpChallenge(
  challengeToken: string | undefined,
  rawPhone: string,
  rawOtp: string
): VerifyOtpResult {
  const phone = normalizeVnPhone(rawPhone);
  const otp = rawOtp.replace(/\D/g, "");

  if (!isValidVnPhone(phone)) {
    return {
      ok: false,
      status: 400,
      message: "Số điện thoại không hợp lệ.",
      clearChallenge: false,
    };
  }

  if (otp.length !== 6) {
    return {
      ok: false,
      status: 400,
      message: "Mã OTP phải gồm đúng 6 chữ số.",
      clearChallenge: false,
    };
  }

  const payload = decodeSignedToken<OtpChallengePayload>(challengeToken);
  if (!payload) {
    return {
      ok: false,
      status: 400,
      message: "Mã OTP đã hết hạn hoặc chưa được yêu cầu. Vui lòng bấm gửi lại mã mới.",
      clearChallenge: true,
    };
  }

  if (payload.phone !== phone) {
    return {
      ok: false,
      status: 400,
      message: "Số điện thoại không khớp với phiên nhận OTP hiện tại.",
      clearChallenge: false,
    };
  }

  const challengeStore = getChallengeStore();
  let state = challengeStore.get(payload.jti);
  if (!state) {
    state = { attempts: 0, used: false, exp: payload.exp };
    challengeStore.set(payload.jti, state);
  }

  if (state.used) {
    return {
      ok: false,
      status: 400,
      message: "Mã OTP này đã được sử dụng. Vui lòng yêu cầu mã mới.",
      clearChallenge: true,
    };
  }

  if (state.attempts >= MAX_OTP_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      message: "Bạn đã nhập sai quá 5 lần. Vui lòng bấm gửi lại mã OTP mới.",
      clearChallenge: true,
    };
  }

  const candidateHash = hashOtp(payload.jti, phone, otp);
  if (!safeEqualText(candidateHash, payload.otpHash)) {
    state.attempts += 1;
    const remaining = MAX_OTP_ATTEMPTS - state.attempts;
    if (remaining <= 0) {
      return {
        ok: false,
        status: 429,
        message: "Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu mã OTP mới.",
        clearChallenge: true,
      };
    }
    return {
      ok: false,
      status: 400,
      message: `Mã OTP không chính xác. Bạn còn ${remaining} lần thử.`,
      clearChallenge: false,
    };
  }

  state.used = true;
  return { ok: true, phone };
}

export function isAdminPhone(phone: string): boolean {
  const configured = process.env.ADMIN_PHONES || "";
  if (!configured.trim()) return false;
  const admins = configured
    .split(",")
    .map((item) => normalizeVnPhone(item.trim()))
    .filter(Boolean);
  return admins.includes(phone);
}

export function createSessionToken(phone: string, customName?: string): {
  user: SessionUser;
  sessionToken: string;
} {
  const cleanPhone = normalizeVnPhone(phone);
  const trimmedName = customName?.trim();
  const user: SessionUser = {
    phone: cleanPhone,
    name: trimmedName && trimmedName.length >= 2 ? trimmedName : `Khách hàng ${cleanPhone.slice(-4)}`,
    role: isAdminPhone(cleanPhone) ? "admin" : "customer",
    verifiedAt: new Date().toISOString(),
  };

  const sessionToken = encodeSignedToken<SessionPayload>({
    ...user,
    exp: Date.now() + SESSION_TTL_MS,
  });

  return { user, sessionToken };
}

export function readSessionToken(token: string | undefined): SessionUser | null {
  const payload = decodeSignedToken<SessionPayload>(token);
  if (!payload) return null;
  return {
    phone: payload.phone,
    name: payload.name,
    role: payload.role,
    verifiedAt: payload.verifiedAt,
  };
}
