# Thiết kế thương mại

| Gói | Giá tham chiếu | Điều kiện truy cập dự kiến |
| --- | --- | --- |
| Free | 0 VND | Khách dùng công cụ cơ bản; có thể có vị trí quảng cáo theo cấu hình và đồng ý khi áp dụng |
| Pro | 49.000 VND/tháng | Quyền batch/pipeline nâng cao, templates, sync và không quảng cáo |
| Team | 199.000 VND/tháng | Không gian chung, template/workflow dùng chung và quản lý thành viên |

Giá lưu trong cấu hình/DB theo đồng tiền và khoảng thời gian; khi đổi giá giữ lịch sử tiền thu và hóa đơn. Entitlement server kiểm tra theo subscription và đội với trạng thái/phạm vi sử dụng. Không mở quyền từ URL, local storage hoặc role tự khai.

## Sự kiện thanh toán

1. Server khởi tạo checkout gắn ID tài khoản hoặc đội và gói đang hoạt động. Hiển thị tổng tiền, chu kỳ và chính sách.
2. Server xác thực chữ ký webhook và so khớp ID giao dịch, loại tiền, số tiền. Dùng unique provider/event ID để replay an toàn.
3. Cập nhật sự kiện, payment và subscription trong transaction. Ghi audit có ID liên kết, tránh lưu chi tiết nhạy cảm.
4. Sau retry hoặc hủy, entitlement tính theo trạng thái đã xác minh; job đối soát phát hiện chênh lệch.
5. Credential production, chính sách phí và quy trình hoàn tiền cần được cấu hình/xác minh bên ngoài.

Quảng cáo dùng ID publisher thật và renderer tích hợp khi bật. Đặt slot ngoài vùng action quan trọng, không can thiệp focus và gắn nhãn rõ. Đo tải trang với cấu hình ads bật theo consent thực tế.
