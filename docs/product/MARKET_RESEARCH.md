# Khảo sát sản phẩm tương đồng

Khảo sát định tính ngày 16/12/2026 từ mô tả chính thức của ba sản phẩm. Các giả thuyết dưới đây cần thử với người dùng VI/JA; dữ liệu khảo sát này chưa đo nhu cầu hoặc doanh thu.

| Sản phẩm | Chức năng công bố | Tác vụ dùng làm chuẩn so sánh | Nguồn |
| --- | --- | --- | --- |
| DevToys | Desktop đa nền tảng, công cụ offline, phát hiện loại nội dung, CLI | Tìm bộ đổi định dạng, xử lý dữ liệu thử, lấy kết quả | [DevToys](https://devtoys.app/) |
| IT-Tools | Tập công cụ trực tuyến và lựa chọn tự host qua container | Mở một công cụ từ danh mục, chạy, chia sẻ đường dẫn công cụ | [IT-Tools README](https://github.com/CorentinTh/it-tools/blob/main/README.md) |
| JSON Formatter | Định dạng và validate JSON, tải lên và tải xuống file | Dán JSON sai, hiểu vị trí lỗi, sửa và lấy file | [JSON Formatter](https://jsonformatter.org/) |

## Giả thuyết và thử nghiệm

| Giả thuyết | Kịch bản đo | Chỉ số ưu tiên |
| --- | --- | --- |
| Công cụ tiếng Nhật trong giao diện tiếng Việt giảm thời gian cho QA outsourcing | QA dùng mẫu CP932, trường độ dài và test case song ngữ | Tỷ lệ hoàn thành, thời gian thực hiện, số lần tra cứu thêm |
| Biểu mẫu hiểu SQL và bảng test tiết kiệm lần chuyển dữ liệu | Từ CSV thống nhất cột đến file SQL để review | Tỷ lệ mapping đúng, lỗi thao tác, thời gian đến file xuất |
| Tải nhanh và xử lý cục bộ tăng số người quay lại | Khách so sánh lần đầu mở, lần quay lại và dùng offline | Lượt dùng thành công, thời gian đến output, số lượt quay lại với đồng ý phân tích |

SEO khởi đầu với trang công cụ có ví dụ nguyên bản, từ khóa theo tác vụ VI/EN/JA và gợi ý công cụ cùng workflow. Ưu tiên các kịch bản Shift-JIS/CP932, test case song ngữ, niên hiệu Nhật và chuyển đổi SQL có dialect công bố. Kiểm chứng nhu cầu tìm kiếm trước khi gán ưu tiên theo lưu lượng.
