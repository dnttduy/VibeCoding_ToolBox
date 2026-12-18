# SEO

| Điều kiện | Cách kiểm tra |
| --- | --- |
| URL locale | Mở `/vi/tools/json-formatter/`, `/en/tools/json-formatter/`, `/ja/tools/json-formatter/` theo trailing slash cấu hình |
| Title/description | Nội dung trang và metadata khớp với mục đích tool theo locale |
| Canonical/hreflang | Canonical tuyệt đối theo locale, alternate tới bản tương đương và dùng host cấu hình |
| Sitemap | Chứa đường dẫn build thành công của trang công khai; bỏ ID chưa triển khai và URL có dữ liệu |
| HTTP/robots | URL chuẩn trả 200 trên host thật; đường dẫn sai trả 404, staging áp chính sách noindex |
| Nội dung | Ví dụ nguyên bản, error case, giới hạn định dạng và hướng sử dụng ngắn |
| Hiệu suất | Đo production có cache cold và browser profile đã ghi, tách mobile/desktop |

Sau deploy, đối chiếu tập URL từ sitemap với các route build. Chỉ gửi sitemap lên công cụ quản trị tìm kiếm sau khi đơn vị vận hành xác minh host thực tế. Trang chính sách và fallback dùng status HTTP và index config phù hợp. Khi đổi slug đã public, cấu hình redirect cố định trên hosting và cập nhật liên kết nội bộ.
