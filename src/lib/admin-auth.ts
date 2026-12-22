import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAMES, readSessionToken, type SessionUser } from "./otp-auth";
import prisma from "./prisma";

export async function getServerSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAMES.session)?.value;
  const session = readSessionToken(token);
  if (!session) return null;

  try {
    const dbUser = await prisma.user.findUnique({
      where: { phone: session.phone },
      select: { name: true, role: true },
    });
    if (dbUser) {
      return {
        ...session,
        name: dbUser.name || session.name,
        role: dbUser.role === "admin" || session.role === "admin" ? "admin" : "customer",
      };
    }
  } catch {
    // Fallback to cookie session if DB read fails
  }
  return session;
}

export async function requireAdminApi(): Promise<
  { ok: true; user: SessionUser } | { ok: false; response: NextResponse }
> {
  const user = await getServerSessionUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Vui lòng đăng nhập tài khoản Quản trị viên (OTP)." },
        { status: 401 }
      ),
    };
  }
  if (user.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Tài khoản của bạn không có quyền Quản trị viên." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, user };
}
