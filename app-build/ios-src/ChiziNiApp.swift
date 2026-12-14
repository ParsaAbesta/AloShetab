import SwiftUI

// ─── چیزی‌نی (ChiziNi v1.0) — پوستهٔ iOS ───
// نمایشگر امن وب‌اپ؛ آدرس از config.json خوانده می‌شود (فقط https).
// طبق قاعدهٔ محرمانگی کارفرما، این پوسته صرفاً نمایشگر است و هیچ منطق مالی ندارد.

@main
struct ChiziNiApp: App {
    var body: some Scene {
        WindowGroup {
            ChiziNiWebView()
                .ignoresSafeArea(.all, edges: .bottom)
        }
    }
}
