import crypto from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { getServerSessionUser, requireAdminApi } from "@/src/lib/admin-auth";
import { isValidVnPhone, normalizeVnPhone } from "@/src/lib/otp-auth";
import { serializeWarrantyClaim } from "@/src/lib/serializers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope")?.trim();
    const serial = searchParams.get("serial")?.trim().toUpperCase();

    const user = await getServerSessionUser();

    if (scope === "admin") {
      if (!user || user.role !== "admin") {
        return NextResponse.json(
          { success: false, message: "Cần quyền Quản trị viên." },
          { status: user ? 403 : 401 }
        );
      }

      const claims = await prisma.warrantyClaim.findMany({
        include: {
          warranty: {
            select: {
              serialNumber: true,
              warrantyCode: true,
              productName: true,
              customerName: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({
        success: true,
        claims: claims.map(serializeWarrantyClaim),
      });
    }

    if (serial) {
      const claims = await prisma.warrantyClaim.findMany({
        where: {
          warranty: {
            OR: [{ serialNumber: serial }, { warrantyCode: serial }],
          },
        },
        include: {
          warranty: {
            select: {
              serialNumber: true,
              warrantyCode: true,
              productName: true,
              customerName: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({
        success: true,
        claims: claims.map(serializeWarrantyClaim),
      });
    }

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Vui lòng đăng nhập để xem yêu cầu bảo hành." },
        { status: 401 }
      );
    }

    const claims = await prisma.warrantyClaim.findMany({
      where: { customerPhone: user.phone },
      include: {
        warranty: {
          select: {
            serialNumber: true,
            warrantyCode: true,
            productName: true,
            customerName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      claims: claims.map(serializeWarrantyClaim),
    });
  } catch (error) {
    console.error("[GET /api/warranties/claims]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải danh sách yêu cầu bảo hành." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      serialNumber?: string;
      customerPhone?: string;
      issueDesc?: string;
    };

    const serialNumber = (body.serialNumber || "").trim().toUpperCase();
    const customerPhone = normalizeVnPhone(body.customerPhone || "");
    const issueDesc = (body.issueDesc || "").trim();

    if (!serialNumber) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập mã Serial hoặc mã Bảo hành." },
        { status: 400 }
      );
    }
    if (!isValidVnPhone(customerPhone)) {
      return NextResponse.json(
        { success: false, message: "Số điện thoại liên hệ không hợp lệ." },
        { status: 400 }
      );
    }
    if (issueDesc.length < 10) {
      return NextResponse.json(
        { success: false, message: "Vui lòng mô tả tình trạng lỗi tối thiểu 10 ký tự." },
        { status: 400 }
      );
    }

    const warranty = await prisma.warranty.findFirst({
      where: {
        OR: [{ serialNumber }, { warrantyCode: serialNumber }],
      },
    });

    if (!warranty) {
      return NextResponse.json(
        { success: false, message: `Không tìm thấy thiết bị có mã "${serialNumber}".` },
        { status: 404 }
      );
    }

    if (warranty.expiresAt.getTime() <= Date.now()) {
      return NextResponse.json(
        { success: false, message: "Thiết bị đã hết thời hạn bảo hành chính hãng." },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const claim = await tx.warrantyClaim.create({
        data: {
          claimCode: `YC-${new Date().getFullYear()}-${crypto.randomInt(100, 999)}`,
          warrantyId: warranty.id,
          customerPhone,
          issueDesc,
          status: "PENDING",
        },
        include: {
          warranty: {
            select: {
              serialNumber: true,
              warrantyCode: true,
              productName: true,
              customerName: true,
            },
          },
        },
      });

      await tx.warranty.update({
        where: { id: warranty.id },
        data: { status: "REPAIRING" },
      });

      return claim;
    });

    return NextResponse.json(
      {
        success: true,
        message: `Đã tiếp nhận yêu cầu bảo hành ${created.claimCode}. Kỹ thuật viên sẽ liên hệ trong 2 giờ.`,
        claim: serializeWarrantyClaim(created),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/warranties/claims]", error);
    return NextResponse.json(
      { success: false, message: "Không thể gửi yêu cầu bảo hành." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const adminCheck = await requireAdminApi();
  if (!adminCheck.ok) return adminCheck.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      status?: string;
      technicianNote?: string;
    };

    const allowedStatuses = ["PENDING", "IN_PROGRESS", "RESOLVED", "REJECTED"];
    if (!body.id || !body.status || !allowedStatuses.includes(body.status)) {
      return NextResponse.json(
        { success: false, message: "Thiếu mã phiếu yêu cầu hoặc trạng thái không hợp lệ." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const claim = await tx.warrantyClaim.update({
        where: { id: body.id },
        data: {
          status: body.status,
          ...(body.technicianNote !== undefined
            ? { technicianNote: body.technicianNote.trim() }
            : {}),
        },
        include: {
          warranty: true,
        },
      });

      if (body.status === "RESOLVED" || body.status === "REJECTED") {
        const isExpired = claim.warranty.expiresAt.getTime() <= Date.now();
        await tx.warranty.update({
          where: { id: claim.warrantyId },
          data: { status: isExpired ? "EXPIRED" : "ACTIVE" },
        });
      } else {
        await tx.warranty.update({
          where: { id: claim.warrantyId },
          data: { status: "REPAIRING" },
        });
      }

      return claim;
    });

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật phiếu ${updated.claimCode}.`,
      claim: serializeWarrantyClaim(updated),
    });
  } catch (error) {
    console.error("[PATCH /api/warranties/claims]", error);
    return NextResponse.json(
      { success: false, message: "Không thể cập nhật yêu cầu bảo hành." },
      { status: 500 }
    );
  }
}
