# Hướng dẫn triển khai

## A. Core static

1. Giải nén Source ZIP, mở terminal trong thư mục DevToolBox, dùng phiên bản Node được chốt trong `package.json` và workflow CI.
2. Chạy từ thư mục chứa npm lockfile.

   ```sh
   npm ci
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

3. Kiểm tra thư mục `out/`. Kiểm thử bản build tại localhost bằng script `npm start` nếu có. Có thể phục vụ tệp tĩnh trên máy có Python bằng `python -m http.server 3000 --directory out` nếu route build đã dùng thư mục index.
4. Đặt site sau HTTPS với fallback 404 thật, cùng nguyên tắc route tệp/thư mục đã kiểm chứng. Trên Cloudflare Pages, preset Next.js (Static HTML Export) dùng thư mục output `out`. Với project này, ưu tiên `npm run build` để giữ các bước build gắn trong package scripts. [Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/)
5. Cấu hình site URL theo mẫu env và build lại để metadata dùng đúng hostname. Kiểm tra deep-link VI/EN/JA, JS/CSS, manifest, offline sau lần đầu và sitemap dùng origin dự kiến. Việc cung cấp host static và xác minh domain cần môi trường do người vận hành quản lý.

Service worker chạy trong secure context. Localhost hỗ trợ thử lưu cache; deploy công khai cần HTTPS. [MDN Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)

## B. Full platform

Chỉ triển khai các API và backend đã có trong bản nghiệm thu. Bắt đầu bằng PostgreSQL theo Database ZIP trên một DB riêng, sau đó xác nhận migration/seed/role và smoke test endpoint. Cấu hình kết nối database, host API, cookie hoặc secret session, HTTPS, gửi email/payment/ads/AI và các điều kiện retention theo thành phần có bật. Reverse proxy đặt cùng origin để giảm cấu hình CORS. Rà soát pool DB và timeout trong runtime được chọn. Theo dõi checklist phát hành kèm bằng chứng đã thử trên host/DB dự kiến.

## Quay lui

- Static: giữ nguyên artifact đã kiểm tra, hash và env build để triển khai lại. Rà service worker version sau khi quay lui nếu sử dụng cache offline.
- API: đánh giá code có đọc được schema hiện hành trước khi quay lui. Dùng migration có tương thích tiến/lùi ở giao đoạn chuyển đổi, hoặc phục hồi DB theo quy trình đã diễn tập.
- Luôn chạy smoke test trên URL sau quay lui. Bảo lưu log sự cố, thời điểm, artifact và hash.
