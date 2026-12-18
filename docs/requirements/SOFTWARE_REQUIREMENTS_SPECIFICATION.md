# Đặc tả DevToolBox

DevToolBox là tập hợp công cụ web dành cho lập trình viên, QA, BA, DevOps và người làm dự án Nhật. Một lượt sử dụng cơ bản gồm mở trang, tìm công cụ, thử với dữ liệu mẫu hoặc dữ liệu của người dùng, xử lý và lấy kết quả. Người dùng có thể hoàn thành lượt này dưới vai trò khách.

## Phạm vi và mốc giao

| Mốc | Phạm vi mục tiêu | Điều kiện để nghiệm thu |
| --- | --- | --- |
| M0 | Nền tảng, registry, giao diện, ba ngôn ngữ và DB | Build, ma trận truy vết, kiểm thử nền và DB |
| M1 | 40 công cụ nền tảng tích lũy | Tool dùng được độc lập, có kiểm thử và tài liệu |
| M2 | 80 công cụ, mở rộng Japanese IT và QA | Dữ liệu Nhật, ranh giới và Unicode đã kiểm chứng |
| M3 | 120 công cụ, workspace/API/programming | Kiểm tra pipeline và chuyển đổi dữ liệu giữa các bước |
| M4 | 180 công cụ, batch/DevOps/file/diagram | Giới hạn tài nguyên, khả năng hủy và xử lý lỗi từng file |
| M5 | 245 công cụ thuộc 15 nhóm và full platform | Đạt tiêu chí tool, nền tảng, phân quyền, triển khai và lưu vết |

Danh sách 245 mã gốc nằm ở mục 6 của `.agent/MASTER_REQUIREMENTS.md`. Giữ các mã đã cấp khi thêm bản dịch, sửa slug hoặc thay đổi thư viện. Ma trận tool ở cấp dự án và báo cáo nghiệm thu mới nhất xác định phạm vi thực tế của bản bàn giao.

## Dữ liệu và tích hợp

- Core web xử lý dữ liệu trong trình duyệt. Input/output là dữ liệu phiên thao tác; tuỳ chọn giao diện, mã yêu thích và lượt gần đây có thể lưu cục bộ.
- Full platform bổ sung tài khoản, đội, đồng bộ, entitlement, thanh toán và admin qua dịch vụ riêng. PostgreSQL quản lý dữ liệu vận hành và cấu hình. Phụ thuộc email, quảng cáo, thanh toán và AI cần cấu hình môi trường riêng.
- Database ZIP phải khởi tạo và kiểm tra được từ một thư mục trống với PostgreSQL tương thích.
- Source ZIP phải chứa đủ lockfile, mã nguồn, tài liệu, bộ kiểm thử và trạng thái khôi phục.

Đọc [yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md), [yêu cầu phi chức năng](NON_FUNCTIONAL_REQUIREMENTS.md), [tiêu chí nghiệm thu](ACCEPTANCE_CRITERIA.md) và [ma trận truy vết](REQUIREMENT_TRACEABILITY_MATRIX.csv).
