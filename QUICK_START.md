# Chạy DevToolBox

1. Giải nén DevToolBox_SourceCode.zip. Mở PowerShell hoặc Terminal trong thư mục DevToolBox.
2. Kiểm tra `node --version`. Dùng Node.js 24 và npm 11.
3. Chạy `npm ci`, `npm run build`, `npm start` rồi mở http://127.0.0.1:3000/vi/.
4. Dùng `npm run dev` khi sửa giao diện. Khi thêm hoặc đổi metadata công cụ, chạy `npm run catalog` trước khi khởi động dev.
5. Chạy `npm run lint`, `npm run typecheck`, `npm test`. Để chạy E2E, dùng `npx playwright install chromium`, build, rồi `npm run test:e2e`. Có thể cung cấp đường dẫn Chromium có sẵn qua CHROMIUM_PATH.
6. Nếu cần API tài khoản, giải nén DevToolBox_Database.zip và chạy các bước trong DATABASE_SETUP.md. Sau đó chạy API theo services/platform/README.md.

Triển khai tĩnh bằng nội dung apps/web/out sau build. Đặt NEXT_PUBLIC_SITE_URL thành origin chính thức trước build để xuất sitemap, canonical và hreflang. Trang gốc và đường dẫn không kết thúc bằng dấu / cần tương thích cấu hình static host. Bản Docker lõi ở Dockerfile và docker-compose.yml.
