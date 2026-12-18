# Thiết kế giao diện và trải nghiệm

## Luồng

| Bề mặt | Tác vụ chính | Trạng thái cần bao phủ |
| --- | --- | --- |
| Trang chủ | Tìm kiếm, mở nhóm và đi đến tool | Không kết quả, mở palette, đổi ngôn ngữ, theme |
| Danh mục | Tìm phạm vi hợp lệ, phân nhóm và quay lại kết quả | Danh mục trống, filter, nhãn hữu ích cho screen reader |
| Tool | Dán/nhập dữ liệu, xem ví dụ, chọn chế độ, chạy, lấy kết quả | Chưa nhập, đang chạy, lỗi có hướng sửa, clip bị từ chối, kết quả rỗng hợp lệ |
| Yêu thích/gần đây | Mở lại tool nhanh | Danh sách trống, mã cũ/mục đã tắt, storage bị chặn |
| Full platform | Theo dõi team, gói và quản trị | Session hết hạn, thiếu quyền, lỗi backend và phục hồi |

## Bố cục và tương tác

- Kích cỡ rộng có khu duyệt và vùng thao tác. Với tool so sánh, input và output đặt cạnh nhau khi đủ chiều ngang; điện thoại đưa input, option, chạy rồi output theo thứ tự đọc.
- Ctrl+K hoặc Cmd+K mở palette; Escape đóng, up/down duyệt lựa chọn, Enter thực thi. Khi đóng, trả focus về control phù hợp.
- Khi có lỗi, thông báo nói rõ trường nào và dữ liệu cần sửa. Duy trì nội dung đã nhập.
- Ví dụ và tài liệu nằm gần tool. Tên VI/EN/JA xuất hiện trong search theo hành vi công bố. Link nội bộ giữ locale hiện tại.
- Quảng cáo sau này chỉ hiện ngoài vùng thao tác và dùng nhãn có thể đọc. Tích hợp trả phí hoặc AI có trạng thái riêng khi chưa cấu hình.

Mục tiêu đối chiếu [WCAG 2.2](https://www.w3.org/TR/WCAG22/) cho navigation, focus, contrast và status message.
