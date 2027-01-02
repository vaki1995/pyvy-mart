package vn.pyvymart.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.CapConfig;
import org.json.JSONException;
import org.json.JSONObject;

/** Mở hệ thống của tiệm trong app. Địa chỉ cố định lúc đóng gói, hoặc do người dùng nhập. */
public class MainActivity extends BridgeActivity {

    private static final String MANG_TRONG_TIEM = "android.permission.ACCESS_LOCAL_NETWORK";
    private final ActivityResultLauncher<String> xinMang = registerForActivityResult(
        new ActivityResultContracts.RequestPermission(),
        (duoc) -> {
            if (duoc) recreate();
        }
    );

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        String diaChi = TiemPlugin.diaChi(this);
        CapConfig.Builder c = new CapConfig.Builder(this)
            .setErrorPath("index.html")
            .setBackgroundColor("#F8F9F6")
            .setAppendedUserAgentString("PyVyApp/" + BuildConfig.LOAI)
            .setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
            .setLoggingEnabled(BuildConfig.DEBUG)
            .setPluginsConfiguration(thanhHeThong());
        if (!diaChi.isEmpty()) c.setServerUrl(diaChi).setStartPath(BuildConfig.TRANG_DAU);
        config = c.create();
        registerPlugin(TiemPlugin.class);
        super.onCreate(diaChi.equals(luuLanTruoc(savedInstanceState)) ? savedInstanceState : null);
        EdgeToEdge.enable(this);
        // Nút quay lại: về trang trước, hết trang thì thu app lại mà không mất giỏ hàng.
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    if (bridge != null && bridge.getWebView().canGoBack()) bridge.getWebView().goBack();
                    else moveTaskToBack(true);
                }
            }
        );
        if (webViewCu()) {
            new AlertDialog.Builder(this)
                .setTitle("Cần cập nhật điện thoại")
                .setMessage("Phần hiển thị trang web trên máy này đã cũ nên app chạy không đúng. Bấm Cập nhật để cập nhật Android System WebView, rồi mở lại app.")
                .setPositiveButton("Cập nhật", (d, w) -> capNhatWebView())
                .setNegativeButton("Để sau", null)
                .show();
        }
        // Từ Android 17, app phải xin phép mới nối được máy trong cùng wifi.
        if (Build.VERSION.SDK_INT >= 37 && trongTiem(diaChi) && checkSelfPermission(MANG_TRONG_TIEM) != PackageManager.PERMISSION_GRANTED) {
            xinMang.launch(MANG_TRONG_TIEM);
        }
    }

    @Override
    public void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putString("diaChi", TiemPlugin.diaChi(this));
    }

    /** Hệ thống của tiệm cần trình duyệt Chrome 111 trở lên. */
    private static boolean webViewCu() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null || p.versionName == null || "com.huawei.webview".equals(p.packageName)) return false;
        try {
            return Integer.parseInt(p.versionName.split("\\.")[0]) < 111;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    private void capNhatWebView() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        String goi = p == null ? "com.google.android.webview" : p.packageName;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + goi)));
        } catch (ActivityNotFoundException e) {
            // Máy không có cửa hàng hay trình duyệt nào.
        }
    }

    private static String luuLanTruoc(Bundle b) {
        return b == null ? null : b.getString("diaChi");
    }

    private static boolean trongTiem(String diaChi) {
        return "http".equals(Uri.parse(diaChi).getScheme());
    }

    private static JSONObject thanhHeThong() {
        try {
            return new JSONObject().put("SystemBars", new JSONObject().put("style", "LIGHT"));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }
}
