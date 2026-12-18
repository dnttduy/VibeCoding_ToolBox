# Yêu cầu chức năng

| ID | Hành vi |
| --- | --- |
| FR-01 | Tìm theo từ khóa, nhóm và tên VI/EN/JA. Command palette có phím tắt và mục đang chọn. |
| FR-02 | Mở đường dẫn tool trực tiếp; tiêu đề, mô tả, hướng dẫn, input, điều kiện lỗi và kết quả theo ngữ cảnh. |
| FR-03 | Chạy khách; copy hoặc tải kết quả, dùng mẫu, xóa và thử lại với input đang chỉnh. |
| FR-04 | Đổi VI/EN/JA và giao diện sáng, tối hoặc theo hệ thống; sử dụng hợp lý trên bàn phím và điện thoại. |
| FR-05 | Yêu thích, lịch sử mã tool, cài đặt cục bộ và PWA offline cho trang và tài nguyên đã được lưu. |
| FR-06 | Registry giữ 245 ID của đề bài, nhóm, slug, tên bản dịch, trạng thái và bản phát hành. Chỉ mở trang thao tác cho tool đã triển khai. |
| FR-07 | Pipeline với kiểu dữ liệu rõ ràng, sửa cấu hình, chạy/hủy, import/export; workspace DB và Nhật dùng cùng hợp đồng tool. |
| FR-08 | Batch hỗ trợ nhiều file với lỗi từng file, hủy và kết quả tải về. |
| FR-09 | Tài khoản, phiên, vòng đời mật khẩu và phân quyền server; người dùng tải dữ liệu và xóa tài khoản. |
| FR-10 | Kế hoạch Free/Pro/Team, thành viên và entitlement thực tế. Mọi giao dịch có trạng thái xác minh và nhận webhook lặp an toàn. |
| FR-11 | Admin có phân quyền theo API và truy vết thao tác, quản lý cấu hình tool/nội dung/đội/phản hồi và số liệu đo thực tế. |
| FR-12 | Database ZIP cung cấp schema, migration/seed, bằng chứng kiểm tra, tài liệu quyền, bảng định nghĩa và quy trình sao lưu/phục hồi. |
| FR-13 | Trợ giúp, quyền riêng tư, điều khoản, FAQ, tin phát hành và kênh phản hồi có chủ sở hữu rõ ràng. |
| FR-14 | Trạng thái khôi phục nằm trong source, có task hiện tại, lệnh đã chạy, kết quả và bước kế tiếp có thể tái tạo. |
| FR-15 | Tích hợp AI, email, thanh toán hoặc quảng cáo bật theo cấu hình và trạng thái xác minh; thiếu cấu hình hiện trạng thái tương ứng. |

## Quy tắc theo lĩnh vực

- SQL tạo câu lệnh dạng văn bản với giới hạn dialect được ghi theo từng tool. Câu cập nhật và xóa yêu cầu bộ lọc hoặc xác nhận có chủ ý cho tác vụ được phép.
- JSON/CSV khai báo giới hạn kích thước, định dạng trống, dấu xuống dòng và cách định kiểu. Tách riêng escaping JSON, CSV và SQL để tránh diễn giải sai tại đích.
- Nhật và encoding ghi rõ cách đo grapheme, code point, byte UTF-8 hay CP932. Khoảng thời gian era là khoảng đóng ở đầu và mở ở cuối; mẫu phải đặt ngay hai phía của ranh giới.
- JWT decode chỉ đọc từng phần. Kiểm tra chữ ký cần thuật toán, khóa và kết quả verify riêng từ trình duyệt.
- Tool file phải nêu số lượng và kích thước tối đa. Nếu có ảnh/XLSX/ZIP, xác thực cấu trúc, chính sách tải về và giới hạn giải nén.
