import { NextResponse } from "next/server";
import {
  COOKIE_NAMES,
  SESSION_TTL_MS,
  createSessionToken,
  isAdminPhone,
  isValidVnPhone,
  normalizeVnPhone,
} from "@/src/lib/otp-auth";
import { hashPassword } from "@/src/lib/password";
import prisma from "@/src/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      phone?: string;
      name?: string;
      password?: string;
    };

    const phone = normalizeVnPhone(typeof body.phone === "string" ? body.phone : "");
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!isValidVnPhone(phone)) {
      return NextResponse.json(
        {
          success: false,
          message: "Số điện thoại không đúng định dạng di động Việt Nam (VD: 0982175968).",
        },
        { status: 400 }
      );
    }

    if (name.length < 2) {
      return NextResponse.json(
        {
          success: false,
          message: "Vui lòng nhập họ và tên (tối thiểu 2 ký tự).",
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Mật khẩu phải có ít nhất 6 ký tự.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing && existing.passwordHash) {
      return NextResponse.json(
        {
          success: false,
          message: "Số điện thoại này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập.",
        },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const effectiveRole: "customer" | "admin" =
      existing?.role === "admin" || isAdminPhone(phone) ? "admin" : "customer";

    const savedUser = existing
      ? await prisma.user.update({
          where: { phone },
          data: {
            name,
            passwordHash,
            role: effectiveRole,
          },
        })
      : await prisma.user.create({
          data: {
            phone,
            name,
            passwordHash,
            role: effectiveRole,
          },
        });

    const { user, sessionToken } = createSessionToken(savedUser.phone, savedUser.name);
    user.role = savedUser.role === "admin" ? "admin" : "customer";

    const response = NextResponse.json(
      {
        success: true,
        message: "Đăng ký tài khoản thành công! Đang chuyển hướng...",
        user,
      },
      { status: 201 }
    );

    response.cookies.set(COOKIE_NAMES.session, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    return response;
  } catch (error) {
    console.error("[POST /api/auth/register]", error);
    return NextResponse.json(
      { success: false, message: "Lỗi máy chủ khi đăng ký tài khoản." },
      { status: 500 }
    );
  }
}
