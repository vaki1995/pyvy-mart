# Đóng gói hai app iOS (không ký) rồi mở trên iPhone ảo và chụp màn hình.
set -euo pipefail
mkdir -p chup; xcodebuild -version
PYVY_DU_LIEU=/tmp/tiem nohup npx next start -p 3000 > /tmp/may.txt 2>&1 &
for i in $(seq 60); do curl -sf -o /dev/null http://localhost:3000/ && break; sleep 1; done
IP=$(ipconfig getifaddr en0 || echo 127.0.0.1); MAY="http://$IP:3000"; echo "$MAY"
D=$(xcrun simctl list devices available -j | python3 -c 'import json,sys; print(next(x["udid"] for k,v in sorted(json.load(sys.stdin)["devices"].items(), reverse=True) if "iOS" in k for x in v if x["name"].startswith("iPhone")))')
xcrun simctl boot "$D" & 
cd dien-thoai/ios/App
goi() { xcodebuild -quiet -project App.xcodeproj -scheme App -derivedDataPath "/tmp/xc-$1" "${@:2}" CODE_SIGNING_ALLOWED=NO; }
goi khach -configuration Debug -destination "id=$D" build
goi quanly -configuration Debug -destination "id=$D" -xcconfig ../quanly.xcconfig build
# Bản phát hành cho iPhone thật, chưa ký.
goi khach-ph -configuration Release -destination 'generic/platform=iOS' -archivePath /tmp/khach.xcarchive archive
goi quanly-ph -configuration Release -destination 'generic/platform=iOS' -archivePath /tmp/quanly.xcarchive -xcconfig ../quanly.xcconfig archive
cd ../../..
for l in khach quanly; do echo "$l: $(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' -c 'Print CFBundleDisplayName' /tmp/$l.xcarchive/Products/Applications/App.app/Info.plist | tr '\n' ' ')"; done
xcrun simctl bootstatus "$D"
xem() { xcrun simctl terminate "$D" "$2" 2>/dev/null || true; xcrun simctl launch "$D" "$2" "${@:3}"; sleep 12; xcrun simctl io "$D" screenshot "chup/$1.png"; }
K=vn.pyvymart.khach; Q=vn.pyvymart.quanly
xcrun simctl install "$D" /tmp/xc-khach/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl install "$D" /tmp/xc-quanly/Build/Products/Debug-iphonesimulator/App.app
xem ios-khach-1-noi-tiem $K
xem ios-khach-2-trang-chu $K -diaChi "$MAY"
xem ios-khach-3-hang $K -diaChi "$MAY" -trangDau /cho
xem ios-khach-4-tai-khoan $K -diaChi "$MAY" -trangDau /tai-khoan
xem ios-quanly-1-dang-nhap $Q -diaChi "$MAY"
xem ios-quanly-2-mat-noi $Q -diaChi http://10.255.255.1:3000
sleep 6; xcrun simctl io "$D" screenshot chup/ios-quanly-2-mat-noi.png
