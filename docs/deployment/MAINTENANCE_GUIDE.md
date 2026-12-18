# Bảo trì

## Công cụ mới

1. Lấy ID chưa triển khai từ ma trận, kiểm tra mã không trùng và nhóm đúng yêu cầu.
2. Ghi hợp đồng input/output, giới hạn hiện tại, ví dụ và tên/mô tả từng locale.
3. Đưa logic độc lập vào nhóm package tương ứng rồi gắn UI. Tool file chỉ nhận kiểu file và giới hạn đã công bố.
4. Thêm test phù hợp, trong đó có dữ liệu VI/JA và lỗi. Build và kiểm tra deep link. Cập nhật matrix, checkpoint, changelog và báo cáo thật.

## Cập nhật dependency và release

- Thực hiện trên checkout riêng nếu đã có thay đổi người dùng. Cập nhật package + lockfile có chủ đích, chạy `npm ci` và đọc thay đổi license/Node/browser compatibility.
- So sánh browser smoke và kích thước JS cùng đường dẫn, browser và điều kiện mạng đã ghi. Kiểm thử schema trên DB dùng thử và backup trước migration production.
- Khi sửa lỗi, ghi tái hiện tối thiểu, root cause, bản sửa và regression. Tool đang gây lỗi nghiêm trọng nên được ẩn khỏi trang thao tác/sitemap đến khi sửa.

## Tiếp tục từ checkpoint

Giải nén Source ZIP, đọc `.agent/CURRENT_STATE.md`, `.agent/CHECKPOINT.md`, `.agent/TASK_QUEUE.json`, `.agent/NEXT_ACTION.md` và `.agent/HANDOVER.md`. So sánh source và các kết quả kiểm tra; nếu trạng thái khác với file code/migration thì cập nhật trạng thái trước khi bắt đầu. Tạo checkpoint mới khi hoàn thành nhóm việc nhỏ đủ để tiếp tục.
