import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    @State private var lan = 0

    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 0.973, green: 0.976, blue: 0.965).ignoresSafeArea()
                // Website của khách tự chừa tai thỏ. Trang quản lý thì không, nên app chừa giúp.
                CapacitorView()
                    .id(lan)
                    .ignoresSafeArea(Tiem.loai == "khach" ? .all : .keyboard)
            }
            .onReceive(NotificationCenter.default.publisher(for: Tiem.moLai)) { _ in lan += 1 }
            .onOpenURL { url in
                SceneDelegateProxy.shared.handle(openURL: url)
            }
            .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                SceneDelegateProxy.shared.handle(userActivity: activity)
            }
        }
    }
}
