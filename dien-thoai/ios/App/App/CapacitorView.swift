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
        if !Tiem.diaChi.isEmpty { d.serverURL = Tiem.diaChi }
        return d
    }

    /// Không dùng appStartPath: Capacitor tắt luôn app khi trong gói không có file trùng tên, như /quan-ly.
    override func viewDidLoad() {
        super.viewDidLoad()
        guard Tiem.trangDau != "/", let u = URL(string: Tiem.diaChi + Tiem.trangDau), u.host != nil else { return }
        webView?.load(URLRequest(url: u))
    }

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let c = super.webViewConfiguration(for: instanceConfiguration)
        c.applicationNameForUserAgent = [c.applicationNameForUserAgent, "Mobile/15E148 Safari/604.1"].compactMap { $0 }.joined(separator: " ")
        return c
    }

    private var chanLoi: ChanLoi?

    override func capacitorDidLoad() {
        if let goc = webView?.navigationDelegate as? NSObject & WKNavigationDelegate {
            chanLoi = ChanLoi(goc)
            webView?.navigationDelegate = chanLoi
        }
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

/// Capacitor hiện trang báo lỗi cả khi một trang chỉ bị thay bằng trang khác, như khi khách bấm nhanh hai lần. Bỏ qua các trường hợp đó.
private final class ChanLoi: NSObject, WKNavigationDelegate {
    private let goc: NSObject & WKNavigationDelegate

    init(_ goc: NSObject & WKNavigationDelegate) { self.goc = goc }

    override func responds(to s: Selector!) -> Bool { super.responds(to: s) || goc.responds(to: s) }
    override func forwardingTarget(for s: Selector!) -> Any? { goc }

    private func chiBiThay(_ e: Error) -> Bool {
        let e = e as NSError
        return (e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled) || (e.domain == "WebKitErrorDomain" && e.code == 102)
    }

    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) {
        if !chiBiThay(e) { goc.webView?(w, didFail: n, withError: e) }
    }

    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        if !chiBiThay(e) { goc.webView?(w, didFailProvisionalNavigation: n, withError: e) }
    }
}
