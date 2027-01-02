# PyVy's Mart

Một hệ thống cho cả tiệm, dùng chung một kho dữ liệu:

| Địa chỉ | Dành cho | Có gì |
| --- | --- | --- |
| `/` | Khách | Website và app đặt hàng: tạp hóa, menu nước, giỏ hàng, theo dõi đơn, tài khoản và điểm |
| `/quan-ly` | Chủ tiệm, nhân viên | Quầy bán nhiều đơn, pha chế, đơn hàng, đổi trả, ca làm, hàng hóa, đồ uống, kho, nhập hàng, khách, điểm, voucher, báo cáo, mẫu in |
| `/man-hinh-khach?ma=…` | Màn hình quay về phía khách | Món đang mua, tổng tiền, mã VietQR. Lấy địa chỉ bằng nút Màn hình khách ở quầy |

## App Windows

Tải `PyVy-Mart-cai-dat.exe` ở [bản phát hành mới nhất](https://github.com/vaki1995/pyvy-mart/releases/latest) rồi mở để cài. Không cần cài Node.js hay git. App tự tìm dữ liệu cũ của `chay-tiem.bat` và hỏi có dùng tiếp không, tự báo khi có bản mới, và sao lưu dữ liệu trước khi lên bản. Mỗi lần đẩy code, [GitHub Actions](.github/workflows/app-windows.yml) kiểm thử, cài thử trên Windows rồi phát hành bản mới. Mã app nằm trong `may-tinh/`.

## Chạy bằng chay-tiem.bat

1. Cài [Node.js](https://nodejs.org) bản LTS 22 trở lên.
2. Nhấp đúp `chay-tiem.bat`. Lần đầu mất vài phút để cài và nhập hàng hóa mẫu (nếu có thư mục `du-lieu`).
3. Mở http://localhost:3000/quan-ly, tạo tài khoản chủ tiệm. Website của khách ở http://localhost:3000.

**Lên bản mới:** đóng cửa sổ đen đang chạy, rồi nhấp đúp lại `chay-tiem.bat`. Nếu thư mục đã nối với GitHub, file này tự lấy code mới, giữ một bản sao dữ liệu ở `.data/pg-truoc`, cài lại khi cần rồi mở tiệm. Thư mục `.data` và `du-lieu` không nằm trên GitHub nên không bị đụng tới.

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

## App Android và iOS

Hai app nằm trong `dien-thoai/`: app cho khách và app quản lý. Cách đóng gói và đăng lên cửa hàng: [docs/app-dien-thoai.md](docs/app-dien-thoai.md).

## App cài từ trình duyệt

Website và trang quản lý đều cài được thành app (PWA) từ trình duyệt. Muốn cài trên điện thoại thì hệ thống phải chạy trên địa chỉ `https://`, xem [docs/dua-len-mang.md](docs/dua-len-mang.md).

## Website khi nào hiện món

Món được bật "Hiện trên app và website", đang bán, và còn hàng trong kho. Đồ uống không cần tồn kho. Bật nhiều món một lần ở Hàng hóa.

**Hạn dùng:** ghi ngay trong phiếu nhập, mỗi lô một dòng. Trang Hạn dùng báo lô sắp hết hạn (số ngày báo trước nằm trong Cài đặt). Máy trừ hàng chưa ghi hạn trước, rồi tới lô gần hạn nhất. Website không bán lô đã quá hạn.

**Website và app của khách:** mở `http://localhost:3000`, hoặc xem trước trong Quản lý, mục Website và app.

**Khuyến mãi:** mục Khuyến mãi trong Quản lý, hoặc ngay trong trang chi tiết từng món. Giá khuyến mãi áp dụng cho cả quầy, website và app, tới hết ngày đã chọn thì tự về giá thường.

**Banner và trang chủ:** mục Website và app, nút Sửa banner và trang chủ. Tải banner riêng, đổi thứ tự, đặt tên, ẩn hiện từng khu, hoặc tạo khu tự chọn món.

**Cho mọi món có hàng:** mục Tồn kho, nút Đặt có hàng tất cả. Món đang hết được đặt số tồn tạm và hiện lên website. Khi có số thật, bấm Bỏ tồn tạm: phần tạm chưa bán bị trừ ra, hàng nhập thật giữ nguyên.
