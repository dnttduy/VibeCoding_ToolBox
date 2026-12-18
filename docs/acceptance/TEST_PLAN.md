# Kế hoạch kiểm thử

- Unit cho chuyển đổi, dữ liệu không hợp lệ, giới hạn, Unicode và kiểm tra known vector.
- Integration registry đối chiếu 245 ID, mở toàn bộ ví dụ hiện có với mặc định UI và chạy pipeline kiểm soát định dạng.
- Playwright desktop/mobile cho tìm kiếm, lỗi có thể sửa, download, yêu thích, đổi ngôn ngữ, pipeline, ảnh và offline.
- PostgreSQL sạch để chạy migration, chạy lại, đối chiếu seed/quyền; API chạy bằng runtime login để thử phiên, RBAC và tài khoản.
- Các bước chưa chạy được ghi rõ trong báo cáo nghiệm thu. Ma trận từng công cụ cần bổ sung assertions theo acceptance riêng trước khi nâng trạng thái ACCEPTED.
