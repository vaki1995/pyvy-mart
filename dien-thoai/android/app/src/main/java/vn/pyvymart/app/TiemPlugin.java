package vn.pyvymart.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.WebViewListener;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

/** Phần của điện thoại mà trang web không tự làm được: nhớ địa chỉ tiệm, in, chia sẻ file. */
@CapacitorPlugin(name = "Tiem")
public class TiemPlugin extends Plugin {

    static final boolean CO_DINH = !BuildConfig.DIA_CHI.isEmpty();

    static String diaChi(Context c) {
        return CO_DINH ? BuildConfig.DIA_CHI : c.getSharedPreferences("tiem", Context.MODE_PRIVATE).getString("diaChi", "");
    }

    private boolean canChen = false;

    @Override
    public void load() {
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(bridge.getWebView(), docVo(), Collections.singleton("*"));
        } else {
            canChen = true;
        }
    }

    /** Chờ tối đa chừng này rồi báo chưa mở được, vì máy của tiệm đang tắt thì điện thoại có thể chờ vài phút. */
    private static final long CHO_MS = 12_000;
    private ProgressBar vong;
    private boolean daHien = false;
    private boolean daNghe = false;

    @Override
    protected void handleOnStart() {
        if (daNghe) return;
        daNghe = true;
        String vo = canChen ? docVo() : null;
        WebView web = bridge.getWebView();
        vong = new ProgressBar(getActivity());
        ((ViewGroup) getActivity().findViewById(android.R.id.content)).addView(vong, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        bridge.addWebViewListener(
            new WebViewListener() {
                // WebView cũ không chạy được mã trước trang, nên chèn khi trang bắt đầu và khi trang hiện ra.
                private void chen(WebView w) {
                    if (vo != null) w.evaluateJavascript(vo, null);
                }

                @Override
                public void onPageStarted(WebView w) {
                    chen(w);
                }

                @Override
                public void onPageCommitVisible(WebView w, String url) {
                    daHien = true;
                    vong.setVisibility(View.GONE);
                    chen(w);
                }

                @Override
                public void onPageLoaded(WebView w) {
                    chen(w);
                }
            }
        );
        web.postDelayed(
            () -> {
                if (daHien || getActivity().isDestroyed()) return;
                web.stopLoading();
                web.loadUrl(bridge.getErrorUrl());
            },
            CHO_MS
        );
    }

    private String docVo() {
        try (InputStream i = getContext().getAssets().open("public/vo.js"); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] b = new byte[8192];
            for (int n; (n = i.read(b)) > 0;) o.write(b, 0, n);
            return o.toString("UTF-8");
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @PluginMethod
    public void trangThai(PluginCall call) {
        call.resolve(new JSObject().put("loai", BuildConfig.LOAI).put("diaChi", diaChi(getContext())).put("coDinh", CO_DINH));
    }

    @PluginMethod
    public void datDiaChi(PluginCall call) {
        String d = call.getString("diaChi", "");
        if (CO_DINH || (!d.isEmpty() && !d.matches("https?://[^/?#@\\s]+"))) {
            call.reject("Địa chỉ không hợp lệ");
            return;
        }
        getContext().getSharedPreferences("tiem", Context.MODE_PRIVATE).edit().putString("diaChi", d).commit();
        moLai(call);
    }

    @PluginMethod
    public void moLai(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> {
            Intent i = new Intent(getContext(), MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            getActivity().startActivity(i);
        });
    }

    @PluginMethod
    public void in(PluginCall call) {
        String ten = call.getString("ten", "PyVy's Mart");
        getActivity().runOnUiThread(() -> {
            PrintManager m = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            m.print(ten, bridge.getWebView().createPrintDocumentAdapter(ten), new PrintAttributes.Builder().build());
            call.resolve();
        });
    }

    @PluginMethod
    public void chiaSe(PluginCall call) {
        String ten = call.getString("ten", "pyvy-mart.csv").replaceAll("[^A-Za-z0-9._-]", "_"), loai = call.getString("loai", "application/octet-stream");
        try {
            File thuMuc = new File(getContext().getCacheDir(), "chia-se");
            if (!thuMuc.isDirectory() && !thuMuc.mkdirs()) throw new IOException("mkdir");
            File f = new File(thuMuc, ten);
            try (FileOutputStream o = new FileOutputStream(f)) {
                o.write(Base64.decode(call.getString("duLieu", ""), Base64.DEFAULT));
            }
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_SEND).setType(loai.split(";")[0]).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(android.content.ClipData.newRawUri(ten, u));
            getActivity().startActivity(Intent.createChooser(i, ten));
            call.resolve();
        } catch (IOException | IllegalArgumentException e) {
            call.reject("Không lưu được file", e);
        }
    }
}
