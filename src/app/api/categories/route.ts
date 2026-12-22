import { NextResponse } from "next/server";
import prisma from "@/src/lib/prisma";
import { serializeCategory } from "@/src/lib/serializers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      categories: categories.map(serializeCategory),
    });
  } catch (error) {
    console.error("[GET /api/categories]", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải danh sách danh mục." },
      { status: 500 }
    );
  }
}
