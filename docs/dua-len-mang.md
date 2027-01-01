# Đưa hệ thống lên mạng

Website chạy trên Cloudflare Workers, dữ liệu và ảnh nằm trên Supabase. Làm phần 1 đến 4 một lần; về sau chỉ cần phần 5.

Cần gói Workers Paid (5 USD/tháng): gói miễn phí giới hạn 10 ms xử lý mỗi lượt, không đủ cho bước kiểm tra mật khẩu. Supabase dùng gói Free để chạy thử, gói Pro (25 USD/tháng) khi bán thật để có sao lưu hằng ngày.

Mật khẩu và khóa chỉ nhập vào file `.env` trên máy hoặc vào lệnh `wrangler secret`. Không gửi qua chat, không đưa vào kho mã này.

## 1. Supabase

1. Tạo dự án ở vùng Singapore.
2. Mục Storage: tạo bucket tên `anh`, bật Public.
3. Chép `.env.example` thành `.env` rồi điền:
   - `DATABASE_URL`: địa chỉ "Direct connection", thêm `?sslmode=no-verify` ở cuối để đường truyền được mã hóa. Nếu mạng không có IPv6 thì dùng "Session pooler".
   - `SUPABASE_URL`, `SUPABASE_SECRET_KEY`: trong mục API Keys.
4. Tạo bảng: `npm run di-tru`

## 2. Hàng hóa

`npm run nhap-hang-hoa -- <file> <nguồn> <thư mục ảnh>` nhập danh mục và tải ảnh lên bucket. Ảnh lấy từ website khác cần được thay hoặc xin phép trước khi mở cho khách.

## 3. Cloudflare

1. `npx wrangler login`
2. Nối tới dữ liệu, dùng địa chỉ "Direct connection" (không kèm `sslmode`):

   ```
   npx wrangler hyperdrive create pyvy-mart --connection-string="<địa chỉ>" --caching-disabled
   ```

   Bắt buộc có `--caching-disabled`. Nếu thiếu, tồn kho và trạng thái đơn có thể hiện số cũ tới 60 giây.
3. Chép mã id lệnh vừa in vào `wrangler.jsonc`, thay dãy số 0.

## 4. Lên mạng lần đầu

```
npm run dua-len-mang
npx wrangler secret put SETUP_KEY
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SECRET_KEY
```

Tự đặt `SETUP_KEY` thật khó đoán. Mở địa chỉ lệnh đầu in ra, thêm `/quan-ly` ở cuối, nhập mã này để tạo tài khoản chủ tiệm. Sau đó vào Cài đặt, nhập tài khoản ngân hàng để hiện mã VietQR.

## 5. Mỗi lần cập nhật

```
npm run di-tru
npm run dua-len-mang
```

`npm run di-tru` chạy trước để bảng dữ liệu mới có sẵn khi mã mới lên.

## Chạy thử bản Cloudflare trên máy

Cần một Postgres trên máy, đặt địa chỉ vào biến `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE`, ghi `SETUP_KEY=...` vào `.dev.vars`, rồi `npm run xem-thu`.
