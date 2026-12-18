# Khởi tạo PostgreSQL

Dùng PostgreSQL 17 và PostgreSQL client có `psql`, `pg_dump`, `pg_restore`. Thiết lập `PGHOST`, `PGPORT`, `PGUSER` cho tài khoản migration có quyền tạo database, role và object. Dùng cơ chế quản lý thông tin kết nối của PostgreSQL, chẳng hạn tệp mật khẩu chỉ đọc cho người dùng hiện tại.

- Linux/macOS chạy `bash Scripts/setup.sh devtoolbox`.
- Windows PowerShell chạy `./Scripts/setup.ps1 devtoolbox` với PostgreSQL client trên PATH.
- Docker cho máy phát triển. Sao chép `.env.example` thành `.env`, điền mật khẩu riêng, rồi chạy `docker compose up -d`. Migration tự chạy khi volume mới. Volume đã tồn tại dùng script thiết lập hoặc chạy migration thủ công.
- Với database có sẵn, chạy `psql -X -v ON_ERROR_STOP=1 -d devtoolbox -f Migrations/0001_initial.sql`, sau đó chạy `psql -X -v ON_ERROR_STOP=1 -d devtoolbox -f SQL/99_verify_database.sql`.

Migration quản lý các SQL thành phần. Chỉ chạy migration làm entry point để lưu phiên bản và dùng transaction. SQL/00 tạo database riêng và không nằm trong transaction của migration. Xem DATABASE_SECURITY.md để tạo login cho API.
