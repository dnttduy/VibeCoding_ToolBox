# Unit và coverage

Lệnh `npm test` chạy 226 test core/unit và tích hợp registry trên Node 24.24.0. Báo cáo V8 qua `node --experimental-test-coverage --test-coverage-include='packages/tools/*.mjs' --test tests/unit/*.test.mjs tests/integration/*.test.mjs` cho 90,58% dòng, 74,87% nhánh và 93,19% hàm trong tool modules. Unit platform có 6 test PASS. Các chỉ số coverage chỉ áp dụng cho phạm vi nêu trên.
