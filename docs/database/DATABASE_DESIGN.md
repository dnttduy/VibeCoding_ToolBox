# Thiết kế dữ liệu

`devtoolbox` là schema riêng. ID catalog là số ổn định từ 1–245. Tài khoản, phiên, workflow và đối tượng nghiệp vụ dùng UUID. Khóa ngoại và ràng buộc unique kiểm soát liên kết và tập dữ liệu có hiệu lực. Mỗi workflow có bước theo thứ tự và snapshot phiên bản; template/workflow có chủ sở hữu theo người dùng hoặc tổ chức. Sự kiện thanh toán có khóa duy nhất theo provider để hỗ trợ idempotency khi triển khai logic webhook. Kiểm tra quy tắc cụ thể tại SQL/03–05.

Tài liệu cột đầy đủ nằm trong TableDefinition/Table_Definition.xlsx. Xem ERD/database-erd.mmd cho quan hệ khóa ngoại. Bảng tài khoản lưu password hash và bảng phiên lưu token hash. Xử lý công cụ lõi trong trình duyệt; schema không có bảng lưu input/output mặc định.
