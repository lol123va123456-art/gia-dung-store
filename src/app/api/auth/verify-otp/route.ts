import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  COOKIE_NAMES,
  SESSION_TTL_MS,
  createSessionToken,
  verifyOtpChallenge,
} from "@/src/lib/otp-auth";
import prisma from "@/src/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      phone?: string;
      otp?: string;
      name?: string;
    };

    const rawPhone = typeof body.phone === "string" ? body.phone : "";
    const rawOtp = typeof body.otp === "string" ? body.otp : "";
    const customName = typeof body.name === "string" ? body.name.trim() : undefined;

    const cookieStore = await cookies();
    const challengeToken = cookieStore.get(COOKIE_NAMES.challenge)?.value;

    const result = verifyOtpChallenge(challengeToken, rawPhone, rawOtp);
    if (!result.ok) {
      const errorResponse = NextResponse.json(
        {
          success: false,
          message: result.message,
        },
        { status: result.status }
      );
      if (result.clearChallenge) {
        errorResponse.cookies.delete(COOKIE_NAMES.challenge);
      }
      return errorResponse;
    }

    const { user: initialUser } = createSessionToken(result.phone, customName);

    let effectiveRole: "customer" | "admin" = initialUser.role;
    let effectiveName = initialUser.name;

    try {
      const existing = await prisma.user.findUnique({ where: { phone: result.phone } });
      if (existing) {
        effectiveRole =
          existing.role === "admin" || initialUser.role === "admin" ? "admin" : "customer";
        effectiveName = customName && customName.length >= 2 ? customName : existing.name;
        await prisma.user.update({
          where: { phone: result.phone },
          data: {
            name: effectiveName,
            role: effectiveRole,
          },
        });
      } else {
        await prisma.user.create({
          data: {
            phone: result.phone,
            name: effectiveName,
            role: effectiveRole,
          },
        });
      }
    } catch (dbErr) {
      console.warn("[verify-otp] User DB sync warning:", dbErr);
    }

    const { user, sessionToken } = createSessionToken(result.phone, effectiveName);
    user.role = effectiveRole;

    const response = NextResponse.json({
      success: true,
      message: "Xác thực OTP thành công! Chào mừng bạn quay lại.",
      user,
    });

    response.cookies.delete(COOKIE_NAMES.challenge);
    response.cookies.set(COOKIE_NAMES.session, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    return response;
  } catch (error) {
    console.error("[verify-otp] Unexpected error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Lỗi máy chủ khi xác thực mã OTP.",
      },
      { status: 500 }
    );
  }
}
