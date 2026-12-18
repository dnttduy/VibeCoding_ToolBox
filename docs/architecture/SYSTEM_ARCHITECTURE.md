# Kiến trúc hệ thống

## Core web

Next.js xuất HTML/CSS/JS tại thời điểm build. React điều khiển vùng thao tác tool trong browser. TypeScript giới hạn giao diện giữa routing, registry và thành phần UI, trong khi hàm tool dùng dữ liệu đầu vào và trả dữ liệu đầu ra có thể kiểm thử độc lập. Các dependency có phiên bản trong npm lockfile. Dùng tài liệu deploy của bản Next đã cài để đối chiếu cấu hình build. [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports)

```mermaid
flowchart TD
  route["Trang theo locale"] --> catalog["Metadata và tìm kiếm"]
  route --> workbench["Giao diện thao tác"]
  catalog --> workbench
  workbench --> logic["Hàm xử lý cục bộ"]
  workbench --> userprefs["Tuỳ chọn cục bộ"]
```

## Hợp đồng công cụ

- ID số nguyên thuộc danh mục 1–245 định danh tool giữa source, SEO và DB.
- Metadata chứa slug ổn định, nhóm, tên VI/EN/JA và mapping impl hiện có. Mỗi ID xuất hiện đúng một lần trong catalog.
- Giao diện truyền input, trường thứ hai và các option khi tool có khai báo; logic trả text hoặc Promise và phát sinh lỗi dữ liệu có thể giải thích. Tool cần file đầu ra chỉ hỗ trợ download nếu có định dạng và hàm export phù hợp.
- UI duy trì dữ liệu phiên thao tác, ghi rõ hạn mức cùng đơn vị và có trạng thái đang chạy khi cần.
- Dữ liệu người dùng không thuộc HTML static, slug, query string hoặc logs.

## Ranh giới full platform

Mô hình mục tiêu là static site trước một dịch vụ API Node chạy riêng. API có thể đặt cùng origin dưới `/api/` qua reverse proxy khi có chương trình server thực tế. Dịch vụ giữ session, RBAC và entitlement; PostgreSQL lưu dữ liệu qua application role. Full platform dùng migration của DB ZIP làm chuẩn đối chiếu schema và đặc quyền, còn catalog build cần đồng bộ bằng ID ổn định. Đọc [hợp đồng API dự kiến](../api/API_SPECIFICATION.md).
