import SwiftUI
import Capacitor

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
}
