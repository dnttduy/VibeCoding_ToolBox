# SQL đi kèm backend

Chạy `psql -X -v ON_ERROR_STOP=1 -d devtoolbox -f database/Migrations/0001_initial.sql` trên database mới với tài khoản migration, rồi xác minh bằng database/SQL/99_verify_database.sql. Gói DevToolBox_Database đi kèm chứa script độc lập cho khởi tạo database, backup/restore, ERD và Excel.
