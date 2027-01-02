# Đóng gói hai app iOS (không ký) rồi mở trên iPhone ảo và chụp màn hình.
set -euo pipefail
mkdir -p chup; xcodebuild -version
PYVY_DU_LIEU=/tmp/tiem nohup npx next start -p 3000 > /tmp/may.txt 2>&1 &
for i in $(seq 60); do curl -sf -o /dev/null http://localhost:3000/ && break; sleep 1; done
IP=$(ipconfig getifaddr en0 || echo 127.0.0.1); MAY="http://$IP:3000"; echo "$MAY"
# Chọn iPhone thường: máy gập có hai màn hình nên lệnh chụp đòi chỉ rõ màn hình.
read -r D TEN < <(xcrun simctl list devices available -j | python3 -c 'import json,re,sys; print(next(x["udid"]+" "+x["name"] for k,v in sorted(json.load(sys.stdin)["devices"].items(), reverse=True) if "iOS" in k for x in v if re.fullmatch(r"iPhone \d+( Pro)?( Max)?", x["name"])))'); echo "$TEN"
cd dien-thoai/ios/App
# Hai app chung mã nguồn nên dùng chung chỗ dịch, app thứ hai chỉ mất ít phút.
goi() { echo "$(date +%T) $*"; xcodebuild -quiet -project App.xcodeproj -scheme App -derivedDataPath /tmp/xc CODE_SIGNING_ALLOWED=NO "$@"; }
MAY_AO=(-configuration Debug -destination 'generic/platform=iOS Simulator' ARCHS=arm64)
goi "${MAY_AO[@]}" build; ditto /tmp/xc/Build/Products/Debug-iphonesimulator/App.app /tmp/khach.app
goi "${MAY_AO[@]}" -xcconfig ../quanly.xcconfig build; ditto /tmp/xc/Build/Products/Debug-iphonesimulator/App.app /tmp/quanly.app
# Bản phát hành cho iPhone thật, chưa ký.
goi -configuration Release -destination 'generic/platform=iOS' -archivePath /tmp/khach.xcarchive archive
goi -configuration Release -destination 'generic/platform=iOS' -archivePath /tmp/quanly.xcarchive -xcconfig ../quanly.xcconfig archive
echo "$(date +%T) xong đóng gói"
cd ../../..
for l in khach quanly; do echo "$l: $(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' -c 'Print CFBundleDisplayName' /tmp/$l.xcarchive/Products/Applications/App.app/Info.plist | tr '\n' ' ')"; done
xcrun simctl bootstatus "$D" -b | tail -1; echo "$(date +%T) máy ảo đã mở"
# Chụp xong phải còn chạy: app tự tắt thì ảnh chỉ là màn hình chính của iPhone.
HONG=0
xem() {
  xcrun simctl terminate "$D" "$2" 2>/dev/null || true
  local p; p=$(xcrun simctl launch "$D" "$2" "${@:3}" | sed 's/.*: //'); sleep "${CHO:-12}"; xcrun simctl io "$D" screenshot "chup/$1.png"
  if kill -0 "$p" 2>/dev/null; then echo "ok  $1"; else echo "SAI $1: app đã tự tắt"; HONG=1; fi
}
K=vn.pyvymart.khach; Q=vn.pyvymart.quanly
xcrun simctl install "$D" /tmp/khach.app
xcrun simctl install "$D" /tmp/quanly.app
CHO=30 xem ios-khach-1-noi-tiem $K
xem ios-khach-2-trang-chu $K -diaChi "$MAY"
xem ios-khach-3-hang $K -diaChi "$MAY" -trangDau /cho
xem ios-khach-4-tai-khoan $K -diaChi "$MAY" -trangDau /tai-khoan
xem ios-quanly-1-dang-nhap $Q -diaChi "$MAY"
xem ios-quanly-2-mat-noi $Q -diaChi http://10.255.255.1:3000
sleep 6; xcrun simctl io "$D" screenshot chup/ios-quanly-2-mat-noi.png
exit $HONG
