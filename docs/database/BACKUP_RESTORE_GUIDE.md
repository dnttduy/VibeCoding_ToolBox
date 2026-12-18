# Backup và restore

Sao lưu bằng `bash Scripts/backup.sh devtoolbox devtoolbox.dump` hoặc `./Scripts/backup.ps1 devtoolbox devtoolbox.dump`. Chuẩn bị database đích trống và role nhóm từ SQL/01. Khôi phục bằng `bash Scripts/restore.sh devtoolbox_recovery devtoolbox.dump` hoặc script PowerShell tương ứng. Chạy SQL/99 trên bản phục hồi và kiểm tra quyền gán cho runtime login. Sao lưu role cluster độc lập với dump từng database. Hạn chế quyền đọc bản dump, mã hóa nơi lưu và kiểm tra phục hồi định kỳ.
