import React from "react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-[#101828] text-white/80 pt-10 pb-6 text-xs border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        <div className="space-y-2">
          <div className="font-black text-white text-base">
            GIADUNG<span className="text-[#d70018]">VIET</span>.VN
          </div>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            Chuỗi bán lẻ thiết bị gia dụng và trung tâm kích hoạt, tra cứu bảo hành điện tử chính hãng toàn quốc.
          </p>
          <div className="text-amber-400 font-bold">
            Hotline: 1800.6868 (8:00 - 21:30 hàng ngày)
          </div>
        </div>

        <div>
          <h4 className="font-bold text-white text-xs mb-3 uppercase tracking-wider">
            Thông Tin Đồ Án
          </h4>
          <ul className="space-y-1.5 text-slate-400 text-[11px]">
            <li>Ngành: Lập trình Ứng dụng</li>
            <li>
              Sinh viên: <b className="text-white">TĂNG LÊ DUY LONG</b>
            </li>
            <li>
              Tài khoản VIB: <b className="text-white">382175968</b>
            </li>
            <li>Công nghệ: Next.js 16 + Prisma ORM + SQLite + VietQR</li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white text-xs mb-3 uppercase tracking-wider">
            Liên Kết Nhanh
          </h4>
          <ul className="space-y-1.5 text-slate-400 text-[11px]">
            <li>
              <Link href="/sanpham" className="hover:text-white transition">
                Danh mục tất cả sản phẩm
              </Link>
            </li>
            <li>
              <Link href="/tra-cuu-bao-hanh" className="hover:text-white transition">
                Tra cứu & Gửi yêu cầu bảo hành
              </Link>
            </li>
            <li>
              <Link href="/giohang" className="hover:text-white transition">
                Giỏ hàng của bạn
              </Link>
            </li>
            <li>
              <Link href="/dangnhap" className="hover:text-white transition">
                Đăng nhập OTP / Lịch sử đơn hàng
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white transition">
                Cổng Quản trị Admin
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white text-xs mb-3 uppercase tracking-wider">
            Hệ Thống & Chứng Nhận
          </h4>
          <div className="flex flex-wrap gap-1.5 text-[10px] text-slate-300">
            <span className="bg-slate-800 px-2 py-1 rounded">VietQR Napas247</span>
            <span className="bg-slate-800 px-2 py-1 rounded">VIB Partner</span>
            <span className="bg-slate-800 px-2 py-1 rounded">e-Warranty 24T</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-4">
            © 2026 GiaDungViet.vn — Đồ án tốt nghiệp chuyên ngành Lập trình Ứng dụng.
          </p>
        </div>
      </div>
    </footer>
  );
}
