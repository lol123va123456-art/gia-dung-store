import { NextResponse } from "next/server";
import { COOKIE_NAMES } from "@/src/lib/otp-auth";

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: "Đã đăng xuất tài khoản.",
  });

  response.cookies.delete(COOKIE_NAMES.session);
  response.cookies.delete(COOKIE_NAMES.challenge);

  return response;
}
