# Phạm vi kiểm tra bảo mật

Đã chạy validation password, hash/salt, token, origin, rate-limit và tuỳ chọn opt-in. Đã xác minh runtime role không sửa quyền người dùng hoặc xoá audit log, và user thường bị từ chối truy cập admin. Core test bảo vệ literal SQL, CSV formula, kiểm loại tệp và phân biệt đọc JWT với xác minh chữ ký. Chưa thực hiện kiểm tra đầy đủ mọi dependency, trình duyệt, hạ tầng, throughput và model quyền của các module còn lại.
