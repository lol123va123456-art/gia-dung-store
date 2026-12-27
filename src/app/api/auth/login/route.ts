import { NextResponse } from "next/server";
import {
  COOKIE_NAMES,
  SESSION_TTL_MS,
  createSessionToken,
  isAdminPhone,
  isValidVnPhone,
  normalizeVnPhone,
} from "@/src/lib/otp-auth";
import { verifyPassword } from "@/src/lib/password";
import prisma from "@/src/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      phone?: string;
      password?: string;
    };

    const phone = normalizeVnPhone(typeof body.phone === "string" ? body.phone : "");
    const password = typeof body.password === "string" ? body.password : "";

    if (!isValidVnPhone(phone)) {
      return NextResponse.json(
        {
          success: false,
          message: "Số điện thoại không đúng định dạng di động Việt Nam.",
        },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        {
          success: false,
          message: "Vui lòng nhập mật khẩu.",
        },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({ where: { phone } });
    if (!dbUser) {
      return NextResponse.json(
        {
          success: false,
          message: "Số điện thoại này chưa có tài khoản. Vui lòng chuyển sang tab Đăng ký.",
        },
        { status: 401 }
      );
    }

    if (!dbUser.passwordHash) {
      return NextResponse.json(
        {
          success: false,
          message: "Tài khoản này chưa thiết lập mật khẩu. Vui lòng vào tab Đăng ký để tạo mật khẩu.",
        },
        { status: 401 }
      );
    }

    if (!verifyPassword(password, dbUser.passwordHash)) {
      return NextResponse.json(
        {
          success: false,
          message: "Mật khẩu không chính xác. Vui lòng thử lại.",
        },
        { status: 401 }
      );
    }

    const effectiveRole: "customer" | "admin" =
      dbUser.role === "admin" || isAdminPhone(dbUser.phone) ? "admin" : "customer";

    if (effectiveRole !== dbUser.role) {
      await prisma.user.update({
        where: { id: dbUser.id },
        data: { role: effectiveRole },
      });
    }

    const { user, sessionToken } = createSessionToken(dbUser.phone, dbUser.name);
    user.role = effectiveRole;

    const response = NextResponse.json({
      success: true,
      message: "Đăng nhập thành công! Chào mừng bạn quay lại.",
      user,
    });

    response.cookies.set(COOKIE_NAMES.session, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    return response;
  } catch (error) {
    console.error("[POST /api/auth/login]", error);
    return NextResponse.json(
      { success: false, message: "Lỗi máy chủ khi đăng nhập." },
      { status: 500 }
    );
  }
}
