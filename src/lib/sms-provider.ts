import crypto from "node:crypto";
import { toE164VnPhone } from "./otp-auth";

export type OtpProviderId = "demo" | "textbee" | "esms" | "speedsms" | "twilio" | "telegram";

export interface OtpDispatchResult {
  ok: boolean;
  provider: OtpProviderId;
  isRealDelivery: boolean;
  channelLabel: string;
  demoOtp?: string;
  providerRef?: string;
  error?: string;
}

export interface ProviderSummary {
  provider: OtpProviderId;
  isRealDelivery: boolean;
  label: string;
  description: string;
}

const VALID_PROVIDERS: OtpProviderId[] = [
  "demo",
  "textbee",
  "esms",
  "speedsms",
  "twilio",
  "telegram",
];

/**
 * Xác định cổng gửi OTP đang kích hoạt dựa theo biến môi trường `.env`.
 */
export function resolveActiveOtpProvider(): OtpProviderId {
  const requested = process.env.OTP_PROVIDER?.trim().toLowerCase();
  if (requested && VALID_PROVIDERS.includes(requested as OtpProviderId)) {
    return requested as OtpProviderId;
  }

  if (process.env.TEXTBEE_API_KEY) return "textbee";
  if (process.env.ESMS_API_KEY && process.env.ESMS_SECRET_KEY) return "esms";
  if (process.env.SPEEDSMS_ACCESS_TOKEN) return "speedsms";
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) {
    return "twilio";
  }
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) return "telegram";

  return "demo";
}

export function getSmsProviderSummary(): ProviderSummary {
  const provider = resolveActiveOtpProvider();

  switch (provider) {
    case "textbee":
      return {
        provider,
        isRealDelivery: true,
        label: "SMS thật qua Android Gateway (TextBee)",
        description: "Tin nhắn OTP được gửi trực tiếp từ SIM gắn trên điện thoại Android của bạn.",
      };
    case "esms":
      return {
        provider,
        isRealDelivery: true,
        label: "SMS thật qua cổng eSMS.vn",
        description: "Tin nhắn OTP được gửi qua hạ tầng nhà mạng Việt Nam thông qua eSMS.vn.",
      };
    case "speedsms":
      return {
        provider,
        isRealDelivery: true,
        label: "SMS thật qua cổng SpeedSMS.vn",
        description: "Tin nhắn OTP được gửi tới số di động qua REST API của SpeedSMS.vn.",
      };
    case "twilio":
      return {
        provider,
        isRealDelivery: true,
        label: "SMS thật qua Twilio",
        description: "Tin nhắn OTP quốc tế định tuyến về +84 qua API Twilio.",
      };
    case "telegram":
      return {
        provider,
        isRealDelivery: true,
        label: "OTP thật qua Telegram Bot",
        description: "Mã OTP gửi tức thì tới ứng dụng Telegram đã liên kết.",
      };
    default:
      return {
        provider: "demo",
        isRealDelivery: false,
        label: "Chế độ Demo (Giả lập SMS)",
        description: "Chưa cấu hình API SMS thật. Hệ thống hiển thị mã OTP thử nghiệm để kiểm thử luồng đăng nhập.",
      };
  }
}

async function dispatchTextBee(phone: string, message: string): Promise<OtpDispatchResult> {
  const apiKey = process.env.TEXTBEE_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      provider: "textbee",
      isRealDelivery: true,
      channelLabel: "TextBee Android SMS Gateway",
      error: "Thiếu TEXTBEE_API_KEY trong file .env.",
    };
  }

  const endpoint = process.env.TEXTBEE_API_URL || "https://api.textbee.dev/api/v1/gateway/send-sms";
  const deviceId = process.env.TEXTBEE_DEVICE_ID;
  const recipient = toE164VnPhone(phone);

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      recipients: [recipient],
      message,
      ...(deviceId ? { deviceId } : {}),
    }),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as { message?: string; id?: string; error?: string };
  if (!res.ok) {
    return {
      ok: false,
      provider: "textbee",
      isRealDelivery: true,
      channelLabel: "TextBee Android SMS Gateway",
      error: data.message || data.error || `TextBee trả về mã lỗi HTTP ${res.status}`,
    };
  }

  return {
    ok: true,
    provider: "textbee",
    isRealDelivery: true,
    channelLabel: "TextBee Android SMS Gateway",
    providerRef: data.id,
  };
}

async function dispatchSpeedSms(phone: string, message: string): Promise<OtpDispatchResult> {
  const token = process.env.SPEEDSMS_ACCESS_TOKEN;
  if (!token) {
    return {
      ok: false,
      provider: "speedsms",
      isRealDelivery: true,
      channelLabel: "SpeedSMS.vn",
      error: "Thiếu SPEEDSMS_ACCESS_TOKEN trong file .env.",
    };
  }

  const smsType = Number(process.env.SPEEDSMS_TYPE || 2);
  const sender = process.env.SPEEDSMS_SENDER || "";
  const auth = Buffer.from(`${token}:x`).toString("base64");

  const res = await fetch("https://api.speedsms.vn/index.php/sms/send", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: [phone],
      content: message,
      sms_type: smsType,
      sender,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    status?: string;
    code?: string;
    message?: string;
    data?: { tranId?: string | number };
  };

  if (!res.ok || data.status !== "success") {
    return {
      ok: false,
      provider: "speedsms",
      isRealDelivery: true,
      channelLabel: "SpeedSMS.vn",
      error: data.message || `SpeedSMS lỗi mã ${data.code || res.status}`,
    };
  }

  return {
    ok: true,
    provider: "speedsms",
    isRealDelivery: true,
    channelLabel: "SpeedSMS.vn",
    providerRef: data.data?.tranId ? String(data.data.tranId) : undefined,
  };
}

async function dispatchEsms(phone: string, message: string): Promise<OtpDispatchResult> {
  const apiKey = process.env.ESMS_API_KEY;
  const secretKey = process.env.ESMS_SECRET_KEY;
  if (!apiKey || !secretKey) {
    return {
      ok: false,
      provider: "esms",
      isRealDelivery: true,
      channelLabel: "eSMS.vn",
      error: "Thiếu ESMS_API_KEY hoặc ESMS_SECRET_KEY trong file .env.",
    };
  }

  const smsType = process.env.ESMS_SMS_TYPE || "8";
  const brandname = process.env.ESMS_BRANDNAME || "";
  const sandbox = process.env.ESMS_SANDBOX || "0";

  const res = await fetch("https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_post_json/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ApiKey: apiKey,
      SecretKey: secretKey,
      Phone: phone,
      Content: message,
      Brandname: brandname,
      SmsType: smsType,
      IsUnicode: "0",
      Sandbox: sandbox,
      RequestId: crypto.randomUUID(),
    }),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    CodeResult?: string | number;
    ErrorMessage?: string;
    SMSID?: string;
  };

  if (!res.ok || String(data.CodeResult) !== "100") {
    return {
      ok: false,
      provider: "esms",
      isRealDelivery: true,
      channelLabel: "eSMS.vn",
      error: data.ErrorMessage || `eSMS lỗi mã ${data.CodeResult || res.status}`,
    };
  }

  return {
    ok: true,
    provider: "esms",
    isRealDelivery: true,
    channelLabel: "eSMS.vn",
    providerRef: data.SMSID,
  };
}

async function dispatchTwilio(phone: string, message: string): Promise<OtpDispatchResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!sid || !token || !from) {
    return {
      ok: false,
      provider: "twilio",
      isRealDelivery: true,
      channelLabel: "Twilio SMS",
      error: "Thiếu TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN hoặc TWILIO_FROM_NUMBER trong .env.",
    };
  }

  const form = new URLSearchParams({
    To: toE164VnPhone(phone),
    From: from,
    Body: message,
  });

  const auth = Buffer.from(`${sid}:${token}`).toString("base64");
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
  if (!res.ok) {
    return {
      ok: false,
      provider: "twilio",
      isRealDelivery: true,
      channelLabel: "Twilio SMS",
      error: data.message || `Twilio lỗi HTTP ${res.status}`,
    };
  }

  return {
    ok: true,
    provider: "twilio",
    isRealDelivery: true,
    channelLabel: "Twilio SMS",
    providerRef: data.sid,
  };
}

async function dispatchTelegram(phone: string, otp: string): Promise<OtpDispatchResult> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    return {
      ok: false,
      provider: "telegram",
      isRealDelivery: true,
      channelLabel: "Telegram Bot OTP",
      error: "Thiếu TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID trong .env.",
    };
  }

  const text = `🔐 [dogiadungdepnhat.com]\nMã OTP cho SĐT ${phone}: ${otp}\n(Hiệu lực trong 5 phút)`;
  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: { message_id?: number };
  };

  if (!res.ok || !data.ok) {
    return {
      ok: false,
      provider: "telegram",
      isRealDelivery: true,
      channelLabel: "Telegram Bot OTP",
      error: data.description || `Telegram lỗi HTTP ${res.status}`,
    };
  }

  return {
    ok: true,
    provider: "telegram",
    isRealDelivery: true,
    channelLabel: "Telegram Bot OTP",
    providerRef: data.result?.message_id ? String(data.result.message_id) : undefined,
  };
}

/**
 * Gửi mã OTP 6 số theo provider đã cấu hình (mặc định `demo` nếu chưa cài API SMS thật).
 */
export async function sendOtpViaProvider(phone: string, otp: string): Promise<OtpDispatchResult> {
  const provider = resolveActiveOtpProvider();
  // Dùng nội dung không dấu để tương thích tối đa với cổng SMS nhà mạng VN và tiết kiệm cước 160 ký tự
  const asciiMessage = `Ma xac thuc OTP dogiadungdepnhat.com cua ban la ${otp}. Hieu luc 5 phut.`;

  try {
    switch (provider) {
      case "textbee":
        return await dispatchTextBee(phone, asciiMessage);
      case "speedsms":
        return await dispatchSpeedSms(phone, asciiMessage);
      case "esms":
        return await dispatchEsms(phone, asciiMessage);
      case "twilio":
        return await dispatchTwilio(phone, asciiMessage);
      case "telegram":
        return await dispatchTelegram(phone, otp);
      default: {
        console.info(`\n[OTP DEMO] SĐT: ${phone} -> Mã OTP: ${otp} (Hiệu lực 5 phút)\n`);
        const exposeDemo =
          process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_OTP === "true";
        return {
          ok: true,
          provider: "demo",
          isRealDelivery: false,
          channelLabel: "Chế độ Demo",
          demoOtp: exposeDemo ? otp : undefined,
        };
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể kết nối tới cổng gửi SMS.";
    return {
      ok: false,
      provider,
      isRealDelivery: true,
      channelLabel: provider,
      error: `Lỗi kết nối cổng ${provider}: ${message}`,
    };
  }
}
