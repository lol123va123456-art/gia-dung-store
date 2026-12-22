import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { getSmsProviderSummary } from "@/src/lib/sms-provider";
import { getServerSessionUser } from "@/src/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getServerSessionUser();
  const provider = getSmsProviderSummary();

  let dbOk = true;
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbOk = false;
  }

  return NextResponse.json({
    authenticated: Boolean(user),
    user,
    smsProvider: provider,
    dbConnected: dbOk,
  });
}
