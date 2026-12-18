# Hợp đồng API mục tiêu

Core static phục vụ tài nguyên build. Ma trận dưới đây mô tả API full platform cần triển khai và xác minh. Tên đường dẫn là đề xuất và sẽ được đối chiếu bằng test HTTP khi dịch vụ được nối.

| Method và path | Điều kiện | Kết quả chính |
| --- | --- | --- |
| GET /api/health | Network theo môi trường | 200 nếu runtime và điều kiện readiness đã quy định đạt; 503 nếu không sẵn sàng |
| POST /api/auth/register | Rate limit, email chuẩn hóa | 201 hoặc phản hồi đã xử lý xác minh tùy cấu hình |
| POST /api/auth/login | Rate limit, xác thực bí mật | 204 và Set-Cookie nếu hợp lệ; 401 nếu sai |
| POST /api/auth/logout | Phiên, kiểm soát CSRF | 204; phiên được thu hồi |
| GET /api/me | Phiên hợp lệ | Hồ sơ tối thiểu và entitlement đang hiệu lực |
| GET /api/tools | Công khai | Catalog đã bật, phân trang, locale được hỗ trợ |
| GET/PUT /api/me/favorites | Phiên của chủ sở hữu | Chỉ đọc/ghi mã tool của người dùng hiện tại |
| GET/POST /api/me/workflows | Phiên, entitlement và validate schema | Danh sách cá nhân hoặc 201 với workflow/version mới |
| PATCH /api/workflows/{id} | Ownership/check team, version | 200 hoặc 409 khi version cũ |
| POST /api/payments/webhooks/{provider} | Chữ ký và idempotency key | 2xx khi áp dụng xong hoặc đã áp dụng cùng sự kiện |
| GET /api/admin/audit | Phiên và permission | Trang bản ghi giới hạn trường theo permission |
| PATCH /api/admin/tools/{id} | Phiên, permission, CSRF và version | Lưu cấu hình, ghi audit; 409 khi race |
| POST /api/me/export | Phiên mới xác minh theo mức nhạy cảm | Job hoặc download có hạn truy cập |
| DELETE /api/me | Phiên yêu cầu xác minh lại | Xóa/ẩn danh theo chính sách rồi thu hồi phiên |

## Mẫu lỗi

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Dữ liệu chưa đúng định dạng.",
    "requestId": "id-cua-yeu-cau",
    "fields": [{ "path": "body.name", "code": "REQUIRED" }]
  }
}
```

* Bỏ `fields` khi lỗi không gắn với trường. Giữ mã lỗi ổn định và nội dung có thể bản địa hóa. Phản hồi quyền truy cập phải phù hợp với chính sách tránh lộ đối tượng.
* Tách readiness, liveness, audit và log kỹ thuật. Kết quả công cụ core, raw token, mật khẩu và raw payload thanh toán không xuất vào log.
* Retry thao tác giao dịch theo ID hoặc version duy nhất. Tạo dữ liệu và cập nhật entitlement liên quan nằm trong cùng transaction.
