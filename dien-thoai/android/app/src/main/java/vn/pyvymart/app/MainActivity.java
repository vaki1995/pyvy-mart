package vn.pyvymart.app;

import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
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
