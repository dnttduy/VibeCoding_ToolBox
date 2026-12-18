# DevToolBox Platform API

Yêu cầu Node 24.13+ và PostgreSQL với migration ở database/Migrations. Chuẩn bị runtime login theo hướng dẫn trong gói PostgreSQL, đặt `DATABASE_URL` bằng secret manager hoặc môi trường shell, rồi chạy:

```sh
npm ci
npm run typecheck
npm test
npm start
```

Mặc định lắng nghe 127.0.0.1:8787. `PUBLIC_ORIGIN` phải khớp origin của ứng dụng quản lý phiên. Với origin công khai dùng HTTPS và cấu hình reverse proxy. Rate limit dựa trên IP kết nối và chỉ áp dụng trong từng process. Dùng thiết lập ingress phù hợp trước khi phát hành.

- `GET /api/health` kiểm tra phiên bản migration.
- `POST /api/auth/register`, `/api/auth/login`, `/api/auth/logout` quản lý phiên qua cookie. Đăng ký nhận email, password, display_name.
- `/api/me` đọc/sửa/xóa tài khoản. Các endpoint con đọc/ghi tuỳ chọn, yêu thích, lịch sử chọn bật và xuất dữ liệu.
- `GET /api/admin/overview`, `/api/admin/tools`, `/api/admin/flags` cần quyền admin; PATCH mục công cụ hoặc cờ với JSON `{"enabled":true}` cần quyền quản lý.
- `GET /api/tools/availability` công bố ID bị tắt của catalog DB.

API chạy độc lập với frontend tĩnh. Luồng email xác minh/đặt lại, giao diện tài khoản, dashboard quản trị và provider thanh toán thuộc phần chưa hoàn thành.

## Kiểm tra API với PostgreSQL

Trong PostgreSQL test dành riêng cho fixture trên loopback, cấu hình trust cho kết nối cục bộ và đặt DTB_TEST_ADMIN_URL trỏ tới cổng và database postgres của cluster test. Chạy `npm run test:integration`. Harness tạo database mới theo timestamp, xác minh SQL của migration hai lần và kết nối API bằng role runtime. Giữ cluster test tách biệt; xóa cluster theo quy trình môi trường khi hoàn thành. Có thể đặt DTB_MIGRATION_DIR trỏ đến thư mục DB đã giải nén để kiểm tra gói độc lập. Harness thực thi SQL qua node-postgres và diễn giải nhánh migration; việc chạy các script psql, Docker và backup/restore được kiểm tra riêng.
