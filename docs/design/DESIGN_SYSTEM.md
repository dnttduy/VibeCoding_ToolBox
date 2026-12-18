# Hệ thống thiết kế

| Token ngữ nghĩa | Phạm vi | Tiêu chí kiểm tra |
| --- | --- | --- |
| Canvas/surface | Nền trang, khối input, menu | Phân lớp và trạng thái rõ trong sáng/tối |
| Text/muted | Nội dung và mô tả bổ trợ | Văn bản thường đạt 4.5:1 theo mục tiêu WCAG AA |
| Accent/on-accent | Nút chạy, link, mục được chọn | Nhãn rõ, có focus, vẫn nhận biết khi mất màu |
| Divider/focus | Viền field, separator, focus ring | Vùng cần nhận biết đo độ tương phản với vùng liền kề |
| Error/success | Phản hồi run/copy/download | Có văn bản trạng thái, thông báo đọc được bằng assistive tech |
| Radius/spacing | Control, card, painel và grid | Giữ nhịp khoảng cách, tránh cuộn ngang ở 320 CSS px |

- Nội dung thông thường dùng phông sans có fallback cho chữ Việt và Nhật. Input/output kỹ thuật dùng monospace cùng fallback CJK.
- Nút có tên theo tác vụ, chẳng hạn Chạy, Sao chép, Tải xuống. Icon-only cần tên truy cập. Chiều dài bản dịch JA, EN và VI được kiểm tra trên 320 và 390 px.
- Thứ tự heading phản ánh trang, nhóm, tool rồi hướng dẫn. Vùng dài là landmark có tên khi giúp điều hướng.
- Giá trị CSS thực tế nằm trong source. Rà token qua cả ba theme và chế độ tăng độ tương phản của hệ điều hành trước khi nghiệm thu.
