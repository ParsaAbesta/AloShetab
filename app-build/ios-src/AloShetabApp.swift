import SwiftUI

// ─── الوشتاب v1.1 — پوستهٔ iOS (پیام ۲۷) ───
// نمایشگر امن وب‌اپ؛ آدرس از config.json خوانده می‌شود (فقط https).
// طبق قاعدهٔ محرمانگی کارفرما، این پوسته صرفاً نمایشگر است و هیچ منطق مالی ندارد.

@main
struct AloShetabApp: App {
    var body: some Scene {
        WindowGroup {
            AloShetabWebView()
                .ignoresSafeArea(.all, edges: .bottom)
        }
    }
}
