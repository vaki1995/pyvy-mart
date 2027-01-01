# PyVy's Mart

Hệ thống quản lý của tiệm: bán tại quầy, đơn hàng, hàng hóa, tồn kho, nhập hàng, khách, tích điểm và voucher.

## Chạy trên máy Windows

1. Cài [Node.js](https://nodejs.org) bản LTS 22 trở lên.
2. Nhấp đúp `chay-tiem.bat`. Lần đầu mất vài phút để cài và nhập hàng hóa mẫu (nếu có thư mục `du-lieu`).
3. Mở http://localhost:3000, tạo tài khoản chủ tiệm.

Dữ liệu nằm trong thư mục `.data`. Muốn sao lưu thì tắt hệ thống rồi chép thư mục này.

## Cho người phát triển

```
npm install
npm run dev         # chạy thử
npm test            # test nghiệp vụ
npm run typecheck
npm run build && npm start
```

- Chạy trên Cloudflare: xem [docs/dua-len-mang.md](docs/dua-len-mang.md).
- Không có `DATABASE_URL`: dùng Postgres nhúng (PGlite) trong `.data/pg`. Có `DATABASE_URL`: dùng máy chủ Postgres. Các file trong `db/migrations` tự chạy khi khởi động.
- Mọi thay đổi tồn kho, điểm và voucher đi qua `lib/nghiep-vu.ts`, mỗi việc trong một giao dịch.
- Xem `.env.example` cho các biến môi trường.

## Nhập hàng hóa

- Trong phần mềm: Hàng hóa, Nhập từ file (CSV hoặc JSON).
- Kèm ảnh: `npm run nhap-hang-hoa -- <file> <nguồn> <thư mục ảnh>`
- Lấy danh mục mẫu: `npx tsx scripts/lay-kingfoodmart.ts`, kết quả ở `.data/kingfoodmart/`.

Nhập lại cùng nguồn không đụng tới giá bán, giá vốn và tồn kho của tiệm. Hàng mới nhập có tồn bằng 0 và chưa hiện trên app, website.

**Không đưa dữ liệu, ảnh hàng hóa, thông tin khách hay mật khẩu vào kho mã này.** Ảnh lấy từ website khác chỉ để làm mẫu; thay ảnh của tiệm hoặc xin phép trước khi dùng công khai.
