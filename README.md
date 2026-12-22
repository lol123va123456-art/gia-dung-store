# GiaDungViet.vn — Hệ thống Bán lẻ & Quản lý Bảo hành Thiết bị Gia dụng Online

Đồ án tốt nghiệp chuyên ngành **Lập trình Ứng dụng** — Sinh viên thực hiện: **Tăng Lê Duy Long**.

## Công nghệ sử dụng

- **Frontend & Backend API:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4
- **Database & ORM:** Prisma ORM v6 + SQLite (`prisma/dev.db` cho chạy cục bộ, hỗ trợ chuyển sang PostgreSQL trên Supabase/Neon khi deploy)
- **Quản lý trạng thái:** Zustand (lưu giỏ hàng & bảng so sánh vào `localStorage`) + Sonner (thông báo)
- **Xác thực người dùng:** Đăng nhập bằng Số điện thoại + OTP 6 số, Cookie ký HMAC-SHA256 `httpOnly`, hỗ trợ nhiều cổng SMS (`demo`, `textbee`, `esms`, `speedsms`, `twilio`, `telegram`)
- **Thanh toán:** VietQR Napas247 động (VIB Bank - `382175968` - `TĂNG LÊ DUY LONG`) & COD

## Tính năng chính đã hoàn thiện

1. **Cửa hàng trực tuyến (`/` và `/sanpham`, `/sanpham/[id]`):**
   - Tải danh sách sản phẩm trực tiếp từ SQLite qua Prisma.
   - Flash Sale đếm ngược + thanh tiến độ tồn kho thật.
   - Bộ lọc theo danh mục, hãng sản xuất, khoảng giá, tìm kiếm thời gian thực, sắp xếp.
   - Tiện ích tích hợp trên từng sản phẩm: **So sánh thông số kỹ thuật** (tối đa 3 máy), **Tính trả góp 0%**, **Ước tính phí & thời gian giao hàng**.
2. **Giỏ hàng & Thanh toán VietQR (`/giohang`, `/thanhtoan`):**
   - Lưu giỏ hàng bền vững qua Zustand + `localStorage`.
   - Tạo đơn hàng thật trong `prisma.$transaction`, trừ tồn kho, tăng `soldCount`.
   - Khi xác nhận thanh toán VietQR (hoặc khi Admin hoàn tất đơn), hệ thống **tự động sinh mã Serial & mã Phiếu bảo hành điện tử (e-Warranty)**.
   - Tra cứu lịch sử đơn hàng theo SĐT đã đăng nhập OTP hoặc theo Mã đơn + SĐT.
3. **Trung tâm Bảo hành Điện tử e-Warranty (`/tra-cuu-bao-hanh`):**
   - Tra cứu thật theo `Serial Number`, `Mã bảo hành` hoặc `SĐT`.
   - In thẻ bảo hành điện tử (`window.print()`).
   - Gửi phiếu yêu cầu sửa chữa / bảo hành lưu vào database (`WarrantyClaim`).
4. **Cổng Quản trị Admin có phân quyền RBAC (`/admin`):**
   - Yêu cầu đăng nhập OTP bằng SĐT Admin trong biến môi trường `ADMIN_PHONES` (mặc định `0982175968`).
   - `/admin`: KPI doanh thu, đơn hàng, bảo hành, tồn kho thấp thật từ DB + Xuất báo cáo CSV.
   - `/admin/quan-ly-san-pham`: Thêm, sửa tồn kho, bật/tắt Flash Sale, ẩn/xóa sản phẩm.
   - `/admin/quan-ly-don-hang`: Duyệt đơn, chuyển trạng thái giao hàng, xác nhận thanh toán & tự động cấp bảo hành.
   - `/admin/quan-ly-bao-hanh`: Xem toàn bộ Serial bảo hành, kích hoạt thủ công, xử lý yêu cầu sửa chữa & ghi chú kỹ thuật viên.

## Hướng dẫn chạy cục bộ (Local)

```powershell
# 1. Cài dependencies (nếu mới clone)
npm install

# 2. Sinh Prisma Client và đẩy cấu trúc Database
npx prisma generate
npm run db:push

# 3. Nạp dữ liệu mẫu (sản phẩm, đơn hàng, bảo hành, tài khoản admin)
npm run db:seed

# 4. Chạy server phát triển
npm run dev
```

Mở trình duyệt tại: `http://localhost:3000`  
Đăng nhập Admin thử nghiệm (Chế độ OTP Demo): vào `/dangnhap`, nhập SĐT `0982175968`.
