# Thiết kế bảo mật và riêng tư

| Ranh giới | Quy tắc phục vụ triển khai | Xác minh |
| --- | --- | --- |
| Nội dung do khách nhập | Đưa text vào node text có escaping. HTML/SVG/Markdown chỉ preview qua quy trình làm sạch/hạn chế giao thức thích hợp. | Dữ liệu đánh dấu hiển thị dưới dạng text, không tạo nhánh UI ngoài ý muốn. |
| Tool xử lý cục bộ | Dữ liệu đầu vào/ra không vào analytics, log, query, cache offline hoặc local storage. Chỉ tải file khi có thao tác. | Browser network/storage diff trước và sau run với chuỗi mẫu. |
| File | Giới hạn kích cỡ/số trang/số file. Soát đường dẫn ZIP, giới hạn giải nén theo số entry và tổng byte, dùng CSV escaping phù hợp. | Fixture rỗng, Unicode, vượt ngưỡng, tên file sai và archive bị hỏng. |
| API full | Bind parameter PostgreSQL, role tối thiểu, phiên có tuổi, đánh giá quyền tại từng đối tượng, CSRF theo cơ chế phiên, auth rate limit. | Test mỗi role, ownership chéo, session hết hạn và bộ đếm/giới hạn thực tế. |
| Ad/payment/AI | Secret ở môi trường server. Webhook xác thực, idempotency; analytics và quảng cáo theo đồng ý khi áp dụng. | Test thiếu cấu hình, webhook trùng, mất kết nối, rollback và redaction. |
| Resource exhaustion | Đặt hạn mức trước tính toán. Xử lý regex tự do/file nặng trong worker có timeout/cancel trước khi mở công khai. | Đối chiếu giới hạn từng tool với test dữ liệu hết tài nguyên và memory profile. |
| Vận hành | HTTPS; CSP phù hợp static export sau khi thử; cookie Secure/HttpOnly khi có server; bảo đảm secrets không vào ZIP. | HTTPS/header smoke test trên host thật, quét dependency và kiểm tra gói sạch. |

## Trình tự rà soát release

1. Xác định tool chạy ở đâu, kiểu dữ liệu và dependency. Đánh dấu input nhạy cảm, những nơi có lưu trữ và thời gian giữ.
2. Kiểm tra code lấy input, gán HTML, gọi fetch và lưu storage. Đối chiếu action URL, token và biến môi trường qua static bundle.
3. Chạy bộ kiểm tra phòng vệ với fixture được tạo cho môi trường test. Ghi file log, lệnh và phiên bản browser/runtime.
4. Tách tình trạng kiểm tra theo unit, browser, API/DB và dependency. Thiếu điện toán hay dịch vụ dùng trạng thái NOT_EXECUTED.
