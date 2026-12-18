# Checklist phát hành

Điền bằng chứng trong báo cáo của bản release đang kiểm. Checklist là danh sách kiểm tra.

- [ ] Đọc phạm vi FULL hoặc PARTIAL, version, checkpoint, thông tin môi trường.
- [ ] Kiểm tra SHA-256 hai ZIP, giải nén mới và soát secret, node_modules, .git, thư mục build/backup không cần thiết.
- [ ] Dùng đúng Node và lockfile, cài dependency metadata nhất quán.
- [ ] Chạy lint, strict typecheck, unit, integration và build. Ghi lệnh nào chưa chạy.
- [ ] Mở production qua HTTPS thử UI khách, deep links VI/EN/JA, trang 404, phím tắt, clipboard, storage bị chặn.
- [ ] Kiểm tra sitemap, robots và canonical. Domain preview/staging có cấu hình index có chủ đích.
- [ ] Kiểm cache PWA, asset mới sau cập nhật và lưu ý cache khi rollback.
- [ ] Khởi tạo DB ZIP sạch, kiểm schema version, seed, role và restore drill.
- [ ] Xác minh API health, quyền server, cache headers và rate limit nếu full backend có trong release.
- [ ] Đánh giá log, analytics, retention, quảng cáo và banner/consent theo cấu hình thực tế.
- [ ] Định danh rõ credential hoặc dịch vụ còn EXTERNAL_SETUP_REQUIRED.
- [ ] Đối chiếu bản ghi CI, license scan, báo cáo bảo mật/hiệu năng và người chịu trách nhiệm rollback.
