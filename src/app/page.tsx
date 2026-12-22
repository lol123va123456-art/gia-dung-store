import React from "react";
import prisma from "@/src/lib/prisma";
import { serializeProduct } from "@/src/lib/serializers";
import StorefrontHome from "@/src/components/StorefrontHome";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    include: { category: true },
    orderBy: { id: "asc" },
  });

  return <StorefrontHome initialProducts={products.map(serializeProduct)} />;
}
