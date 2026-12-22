import { NextResponse } from "next/server";
import {
  COOKIE_NAMES,
  OTP_TTL_MS,
  checkSendCooldown,
  createOtpChallenge,
  isValidVnPhone,
  maskPhone,
  normalizeVnPhone,
  rollbackOtpChallenge,
} from "@/src/lib/otp-auth";
import { sendOtpViaProvider } from "@/src/lib/sms-provider";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { phone?: string };
    const rawPhone = typeof body.phone === "string" ? body.phone : "";
    const phone = normalizeVnPhone(rawPhone);

    if (!isValidVnPhone(phone)) {
      return NextResponse.json(
        {
          success: false,
          message: "Số điện thoại không đúng định dạng di động Việt Nam (VD: 0982175968).",
        },
        { status: 400 }
      );
    }

    const cooldown = checkSendCooldown(phone);
    if (!cooldown.allowed) {
      return NextResponse.json(
        {
          success: false,
          waitSeconds: cooldown.waitSeconds,
          message: `Vui lòng chờ ${cooldown.waitSeconds} giây trước khi yêu cầu gửi lại mã OTP.`,
        },
        { status: 429 }
      );
    }

    const challenge = createOtpChallenge(phone);
    const dispatch = await sendOtpViaProvider(phone, challenge.otp);

    if (!dispatch.ok) {
      rollbackOtpChallenge(phone, challenge.jti);
      return NextResponse.json(
        {
          success: false,
          provider: dispatch.provider,
          message: dispatch.error || "Không thể gửi mã OTP lúc này. Vui lòng thử lại sau.",
        },
        { status: 502 }
      );
    }

    const response = NextResponse.json({
      success: true,
      phone,
      maskedPhone: maskPhone(phone),
      provider: dispatch.provider,
      channelLabel: dispatch.channelLabel,
      isRealDelivery: dispatch.isRealDelivery,
      cooldownSeconds: challenge.cooldownSeconds,
      expiresInSeconds: challenge.expiresInSeconds,
      demoOtp: dispatch.demoOtp,
      message: dispatch.isRealDelivery
        ? `Mã OTP 6 chữ số đã được gửi qua ${dispatch.channelLabel} tới số ${maskPhone(phone)}.`
        : `Đã tạo mã OTP thử nghiệm cho số ${maskPhone(phone)} (Chế độ Demo).`,
    });

    response.cookies.set(COOKIE_NAMES.challenge, challenge.challengeToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(OTP_TTL_MS / 1000),
    });

    return response;
  } catch (error) {
    console.error("[send-otp] Unexpected error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Lỗi máy chủ khi tạo mã OTP.",
      },
      { status: 500 }
    );
  }
}
