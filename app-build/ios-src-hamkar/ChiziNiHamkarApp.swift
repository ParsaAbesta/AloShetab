import SwiftUI

// ─── چیزی‌نی — پنل همکار (ChiziNi Hamkar v1.1) — پوستهٔ iOS ───
// آدرس از config.json خوانده می‌شود (فقط https) و به مسیر /hamkar اشاره می‌کند.
// دو نقش ورود: همکار (HAMKAR) و معرف (MOAREF) — احراز در سروِیس وب انجام می‌شود.
// طبق قاعدهٔ محرمانگی کارفرما، این پوسته صرفاً نمایشگر است و هیچ منطق مالی ندارد.

@main
struct ChiziNiHamkarApp: App {
    var body: some Scene {
        WindowGroup {
            ChiziNiHamkarWebView()
                .ignoresSafeArea(.all, edges: .bottom)
        }
    }
}
