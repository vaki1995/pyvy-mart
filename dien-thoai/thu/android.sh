set -euo pipefail
PYVY_DU_LIEU=/tmp/tiem nohup npx next start -p 3000 > /tmp/may.txt 2>&1 &
for i in $(seq 60); do curl -sf -o /dev/null http://localhost:3000/ && break; sleep 1; done
for l in khach quanly; do adb install -r dien-thoai/android/app/build/outputs/apk/$l/release/app-$l-release.apk; done
# Máy ảo chậm hay hiện hộp "Pixel Launcher không phản hồi" đè lên app và nuốt phím quay lại.
adb shell settings put global hide_error_dialogs 1
# Hộp đã hiện từ lúc khởi động thì tắt hẳn màn hình chính bị treo.
adb shell am force-stop com.google.android.apps.nexuslauncher
for i in $(seq 20); do adb shell dumpsys window | grep mCurrentFocus | grep -q 'Not Responding' || break; sleep 1; done
adb shell dumpsys window | grep mCurrentFocus
adb shell settings put global window_animation_scale 0
TAT_MAY='pkill -f next-server' node dien-thoai/thu/android.mjs http://10.0.2.2:3000 chup || {
  echo '--- app vừa hỏng'; adb logcat -d -b crash | tail -60
  echo '--- nhật ký app'; adb logcat -d -v time | grep -iE 'vn.pyvymart|capacitor|chromium|ActivityManager.*(kill|died|crash)|lowmemory' | tail -80; exit 1; }
