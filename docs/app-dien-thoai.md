# App Android và iOS

| App | Mã app | Dành cho | Cách phát |
| --- | --- | --- | --- |
| PyVy's Mart | `vn.pyvymart.khach` | Khách | Google Play, App Store |
| PyVy Quản lý | `vn.pyvymart.quanly` | Chủ tiệm, nhân viên | Cài file APK, hoặc TestFlight |

App mở đúng hệ thống đang chạy của tiệm, nên sửa hàng, giá, banner trên trang quản lý là app đổi theo ngay. Chỉ cần đóng gói lại khi đổi địa chỉ website, biểu tượng hoặc phần của riêng điện thoại. Mã app không đổi được sau khi đăng.

App khách ẩn bia rượu (xem `RUOU` trong `lib/web.ts`), có trang `/quyen-rieng-tu` và `/tai-khoan/xoa` theo yêu cầu của hai cửa hàng.

## Dùng thử ngay trong wifi của tiệm

1. Trên máy tính đang chạy PyVy Mart, mở Command Prompt, gõ `ipconfig`, xem dòng IPv4 Address, ví dụ `192.168.1.20`. Nếu Windows hỏi về tường lửa thì cho phép mạng riêng.
2. Cài file APK lên điện thoại Android, nối cùng wifi, mở app và nhập địa chỉ đó. App tự thêm cổng `3000`.

Bản dùng thử của app khách hỏi địa chỉ khi mở. Không đưa bản này lên cửa hàng.

## Đóng gói bản Android để đăng

Cần Node.js 24, Java 21 và Android SDK 37.

```
cd dien-thoai
npm ci
npx cap sync android
cd android
./gradlew bundleKhachRelease -PdiaChi=https://ten-mien-cua-tiem -PsoBan=2 -Pkhoa=/duong-dan/khoa.properties
```

File nằm ở `app/build/outputs/bundle/khachRelease/`. Mỗi lần tải lên phải tăng `soBan`. `khoa.properties` và file `.jks` đi kèm là khóa ký app: giữ riêng, có bản sao, không đưa vào kho mã. Bản APK: `assembleKhachRelease`, `assembleQuanlyRelease`.

## Đóng gói bản iOS để đăng

Cần máy Mac có Xcode 27 và tài khoản Apple Developer.

```
cd dien-thoai && npm ci && npx cap sync ios
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' \
  -archivePath khach.xcarchive DIA_CHI=https://ten-mien-cua-tiem DEVELOPMENT_TEAM=<mã đội> CURRENT_PROJECT_VERSION=2 -allowProvisioningUpdates archive
```

App quản lý: thêm `-xcconfig ../quanly.xcconfig`. Mở file `.xcarchive` trong Xcode, chọn Distribute App.

## Thử tự động

Mỗi lần sửa `dien-thoai/`, [GitHub Actions](../.github/workflows/app-dien-thoai.yml) đóng gói hai app, chạy trên máy ảo Android và iPhone ảo với một tiệm mẫu, rồi giữ lại ảnh chụp màn hình.
