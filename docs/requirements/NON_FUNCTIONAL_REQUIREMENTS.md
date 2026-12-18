# Yêu cầu phi chức năng

| ID | Mục tiêu | Đo hoặc kiểm tra |
| --- | --- | --- |
| NFR-01 | Input/output ở trình duyệt mặc định | Theo dõi network, storage và sự kiện trong phiên bằng dữ liệu mẫu đánh dấu. |
| NFR-02 | WCAG 2.2 AA | Kiểm tra bàn phím, focus, label, thông báo lỗi, tương phản từng theme, reflow 320 CSS px và zoom 200%. |
| NFR-03 | Lighthouse trang nhẹ performance, accessibility, SEO ≥90 | Static production, ghi URL, phiên bản browser/Lighthouse, cấu hình giả lập, ba lần cold run và median. |
| NFR-04 | Tăng tới 1.000 metadata tool | Registry mã ổn định, module logic phân tách, kiểm tra tải route và kích thước từng chunk. |
| NFR-05 | Tương thích desktop/tablet/mobile | Chrome, Firefox, WebKit khi khả dụng; ghi profile, viewport và platform cho từng run. |
| NFR-06 | Tất cả secret theo môi trường | Soát nguồn, ZIP, client bundle, output CI; cấp quyền DB tối thiểu và ghi nhận thao tác admin. |
| NFR-07 | Kiểm thử logic 90% và tổng code testable 80% | Báo cáo line/branch/function theo phạm vi công cụ đo. Ghi phần loại trừ và lý do. |
| NFR-08 | Hạn mức input và thao tác có rủi ro tài nguyên | File lớn, regex, nén và diff dùng giới hạn theo kiểu dữ liệu; đo bộ nhớ và khả năng hủy trên browser. |
| NFR-09 | Nội dung được index có URL ổn định và thay thế ngôn ngữ | Crawl danh sách đường dẫn trong sitemap, xác nhận 200, title, canonical, hreflang và 404 thật. |
| NFR-10 | Xây lại và tiếp tục từ artifact | npm ci với lockfile, build trong thư mục trống, khôi phục qua checkpoint, khởi tạo DB ZIP độc lập. |
| NFR-11 | An toàn phát hành | Duyệt dependency/license, regression trước phát hành, thử khôi phục DB và ghi checksum ZIP. |

Ngưỡng trong bảng là mục tiêu. Báo cáo chạy ghi số đo, môi trường và phần chưa kiểm tra.
