# Lỗi trong lúc xác minh

- Bộ chọn E2E role=alert trùng với live region của Next.js. Đã giới hạn bộ chọn trong main và chạy lại thành công.
- Binary Chromium hệ thống trỏ vào đường dẫn vắng; CDN Playwright bị chặn. Đã dùng Chromium headless lấy từ npm để chạy đủ 8 kiểm thử.
- Chế độ offline làm việc với URL đã truy cập sau khi service worker sẵn sàng và trong giới hạn cache. Các công cụ chưa truy cập cần dữ liệu ứng dụng tải lần đầu.
