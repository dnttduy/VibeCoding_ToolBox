# Bản ghi quyết định kiến trúc

## ADR-001 — Build tĩnh cho core web

**Trạng thái:** Đã chọn cho core.

Các nghiệp vụ format/convert/generate cơ bản xử lý trong trình duyệt, thuận lợi cho khách và hosting static. Next.js export yêu cầu liệt kê route khi build. Cookie xác thực động, Server Actions và route dùng request runtime thuộc dịch vụ full riêng. Đợt thêm chức năng Web chỉ nên coi là đã giao khi chạy được bằng cấu hình triển khai tương ứng. [Giới hạn static export](https://nextjs.org/docs/app/guides/static-exports#unsupported-features)

## ADR-002 — Registry theo ID và ngôn ngữ độc lập

**Trạng thái:** Đã chọn.

ID catalog gốc xuất hiện ở nguồn, file ma trận và seed metadata khi có. Slug giữ nguyên qua đổi tên và đổi bản dịch. Giữ catalog định nghĩa ngay cả với ID chưa triển khai để đối chiếu 245 mục. Trang công khai sinh từ compiler registry dựa trên các tool có implementation. Kiểm tra ID trùng hoặc metadata mồ côi ở lớp tích hợp.

## ADR-003 — PostgreSQL cài độc lập

**Trạng thái:** Đã chọn.

CLI/PSQL, schema version và vai trò tối thiểu giúp kiểm tra DB ZIP độc lập với Node. Đồng bộ định nghĩa bảng, quyền, seed, ERD, dictionary và workbook với cùng migration tại mỗi thay đổi. Dịch vụ full đặt `search_path` có chủ đích hoặc truyền schema-qualified identifiers. Backup phục hồi thử trên database riêng trước khi nâng cấp production.

## ADR-004 — Xử lý cục bộ và lưu trữ tối thiểu

**Trạng thái:** Đã chọn mặc định.

Input/output ở bộ nhớ trang. Local storage chỉ lưu sở thích sử dụng, ý thích và mã tool gần đây nếu có. Offline cache dùng cho tài nguyên ứng dụng trên origin đã chọn. Mọi đồng bộ hoặc tích hợp cần một hành động rõ của người dùng, mục đích cụ thể và thiết kế phân loại dữ liệu.

## ADR-005 — Bằng chứng nghiệm thu theo khả năng kiểm tra

**Trạng thái:** Đã chọn.

Mỗi mốc sử dụng bảng trạng thái có link source/test, log lệnh chạy và blocker. Bản có thể build và ZIP được công bố PARTIAL khi phạm vi 245 tool, full platform hoặc kiểm thử còn dở. Đây là điều kiện trạng thái, độc lập với số commit và số mục trong catalog.
