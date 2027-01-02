import SwiftUI
import Capacitor
import WebKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        TiemViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Mở hệ thống của tiệm trong app. Địa chỉ cố định lúc đóng gói, hoặc do người dùng nhập.
class TiemViewController: CAPBridgeViewController {
    override func instanceDescriptor() -> InstanceDescriptor {
        let d = super.instanceDescriptor()
        d.errorPath = "index.html"
        d.appendedUserAgentString = "PyVyApp/" + Tiem.loai
        if !Tiem.diaChi.isEmpty {
            d.serverURL = Tiem.diaChi
            d.appStartPath = Tiem.trangDau
        }
        return d
    }

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let c = super.webViewConfiguration(for: instanceConfiguration)
        c.applicationNameForUserAgent = [c.applicationNameForUserAgent, "Mobile/15E148 Safari/604.1"].compactMap { $0 }.joined(separator: " ")
        return c
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(TiemPlugin())
        webView?.allowsBackForwardNavigationGestures = true
        guard let url = Bundle.main.url(forResource: "vo", withExtension: "js", subdirectory: "public"), let vo = try? String(contentsOf: url, encoding: .utf8) else {
            fatalError("Thiếu public/vo.js, chạy npx cap sync ios")
        }
        webView?.configuration.userContentController.addUserScript(WKUserScript(source: vo, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !daCho, let w = webView else { return }
        daCho = true
        let vong = UIActivityIndicatorView(style: .large)
        vong.center = CGPoint(x: w.bounds.midX, y: w.bounds.midY)
        vong.autoresizingMask = [.flexibleTopMargin, .flexibleBottomMargin, .flexibleLeftMargin, .flexibleRightMargin]
        vong.startAnimating()
        w.addSubview(vong)
        cho(w, vong, 40)
    }

    private var daCho = false

    /// Chờ tối đa 12 giây rồi báo chưa mở được, vì máy của tiệm đang tắt thì điện thoại có thể chờ cả phút.
    private func cho(_ w: WKWebView, _ vong: UIView, _ con: Int) {
        w.evaluateJavaScript("location.href !== 'about:blank' && !!document.body") { [weak self, weak w] r, _ in
            guard let self, let w else { return }
            if r as? Bool == true { return vong.removeFromSuperview() }
            if con == 0, let loi = self.bridge?.config.errorPathURL {
                w.stopLoading()
                w.load(URLRequest(url: loi))
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.cho(w, vong, con - 1) }
        }
    }
}
