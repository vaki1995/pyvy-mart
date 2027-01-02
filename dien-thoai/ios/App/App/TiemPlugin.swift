import Capacitor
import UIKit

enum Tiem {
    static let moLai = Notification.Name("TiemMoLai")
    private static func cai(_ k: String) -> String { Bundle.main.object(forInfoDictionaryKey: k) as? String ?? "" }
    static let loai = cai("TiemLoai")
    static var trangDau: String {
        #if DEBUG
        if let t = UserDefaults.standard.string(forKey: "trangDau") { return t }  // để chạy thử mở thẳng một trang
        #endif
        return cai("TiemTrangDau")
    }
    /// App quản lý luôn cho đổi địa chỉ, vì máy ở tiệm có thể chạy trong wifi riêng.
    static let coDinh = loai == "khach" && !cai("TiemDiaChi").isEmpty
    static var diaChi: String {
        get { coDinh ? cai("TiemDiaChi") : UserDefaults.standard.string(forKey: "diaChi") ?? "" }
        set { UserDefaults.standard.set(newValue, forKey: "diaChi") }
    }
}

/// Phần của điện thoại mà trang web không tự làm được: nhớ địa chỉ tiệm, in, chia sẻ file.
@objc(TiemPlugin)
class TiemPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "TiemPlugin"
    let jsName = "Tiem"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "trangThai", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "datDiaChi", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "moLai", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "in", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "chiaSe", returnType: CAPPluginReturnPromise)
    ]

    @objc func trangThai(_ call: CAPPluginCall) {
        call.resolve(["loai": Tiem.loai, "diaChi": Tiem.diaChi, "coDinh": Tiem.coDinh])
    }

    @objc func datDiaChi(_ call: CAPPluginCall) {
        let d = call.getString("diaChi") ?? ""
        let dung = d.isEmpty || d.range(of: "^https?://[^/?#@\\s]+$", options: .regularExpression) != nil
        guard !Tiem.coDinh, dung else { return call.reject("Địa chỉ không hợp lệ") }
        Tiem.diaChi = d
        moLai(call)
    }

    @objc func moLai(_ call: CAPPluginCall) {
        call.resolve()
        DispatchQueue.main.async { NotificationCenter.default.post(name: Tiem.moLai, object: nil) }
    }

    @objc(in:) func inTrang(_ call: CAPPluginCall) {
        let ten = call.getString("ten") ?? "PyVy's Mart"
        DispatchQueue.main.async {
            guard let w = self.bridge?.webView else { return call.reject("Không có trang để in") }
            let info = UIPrintInfo(dictionary: nil)
            info.jobName = ten
            info.outputType = .general
            let c = UIPrintInteractionController.shared
            c.printInfo = info
            c.printFormatter = w.viewPrintFormatter()
            let xong: UIPrintInteractionController.CompletionHandler = { _, _, _ in call.resolve() }
            if UIDevice.current.userInterfaceIdiom == .pad {
                c.present(from: CGRect(x: w.bounds.midX, y: w.bounds.midY, width: 1, height: 1), in: w, animated: true, completionHandler: xong)
            } else {
                c.present(animated: true, completionHandler: xong)
            }
        }
    }

    @objc func chiaSe(_ call: CAPPluginCall) {
        let ten = (call.getString("ten") ?? "pyvy-mart.csv").replacingOccurrences(of: "[^A-Za-z0-9._-]", with: "_", options: .regularExpression)
        let f = FileManager.default.temporaryDirectory.appendingPathComponent(ten)
        guard let d = Data(base64Encoded: call.getString("duLieu") ?? ""), (try? d.write(to: f)) != nil else { return call.reject("Không lưu được file") }
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { return call.reject("Không mở được") }
            let a = UIActivityViewController(activityItems: [f], applicationActivities: nil)
            a.popoverPresentationController?.sourceView = vc.view
            a.popoverPresentationController?.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.midY, width: 1, height: 1)
            vc.present(a, animated: true) { call.resolve() }
        }
    }
}
