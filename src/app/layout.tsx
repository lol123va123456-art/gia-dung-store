import "./globals.css";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import CartDrawer from "@/src/components/CartDrawer";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GiaDungViet.vn | Hệ thống Thiết bị Gia dụng & Bảo hành Điện tử Chính hãng",
  description:
    "Hệ thống kinh doanh thiết bị gia dụng thông minh chính hãng, thanh toán VietQR tự động và quản lý bảo hành điện tử e-Warranty toàn quốc.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body
        className={`${plusJakarta.className} antialiased bg-[#f4f6f8] text-[#1e293b] min-h-screen flex flex-col`}
      >
        {children}
        <CartDrawer />
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
