# Tiêu chí nghiệm thu

## Công cụ riêng

1. ID cố định, tên và mô tả VI/EN/JA, đường dẫn ổn định, nhóm, trạng thái và tài liệu thực tế.
2. Tìm thấy, mở trực tiếp, chạy mẫu và lấy output. Điều kiện lỗi gần ô nhập, có hướng sửa và giữ dữ liệu có thể cứu.
3. Kiểm thử chuẩn, bất thường, rỗng, giới hạn, Unicode VI/JA, dữ liệu lớn và hành vi phòng vệ tùy phạm vi. Dùng round-trip cho định dạng bảo toàn dữ liệu.
4. Metadata có tiêu đề, canonical và hreflang đúng host. Tool đang dở vắng mặt trong sitemap.
5. Unit đạt, kiểm thử UI có bằng chứng, phạm vi xử lý được ghi rõ. Chuyển sang ACCEPTED khi tài liệu, bảo mật liên quan và build đạt.

## Nền tảng

- Core truy cập không cần DB hoặc khóa dịch vụ. Test desktop/mobile, bàn phím, đổi hai chiều theme/ngôn ngữ, storage bị từ chối, mạng ngắt sau khi trang đã được cache, tải lỗi và khôi phục sau lần vào lại.
- Pipeline từ chối bước sai kiểu và import vượt giới hạn; dữ liệu lỗi ở một bước hoặc một file giữ diễn giải chính xác đến UI.
- Full platform test truy cập ngang giữa tài khoản/đội, chuyển quyền, thu hồi session, webhook lặp, rollback transaction và vòng đời xóa tài khoản.
- DB ZIP tự chạy trên DB sạch; xác nhận migration, seed, role login tối thiểu, backup và restore vào DB thử nghiệm.
- Hai ZIP có SHA-256 bên ngoài ZIP, giải nén được, rà file cấm, làm lại các bước xác minh và có đường dẫn checkpoint.
