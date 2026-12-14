import SwiftUI

// ─── چیزی‌نی — پنل مدیریت (ChiziNi v1.0) — پوستهٔ iOS ───
// آدرس از config.json خوانده می‌شود (فقط https) و به مسیر /admin اشاره می‌کند.
// ورود با دو سطح دسترسی: مالک (OWNER) و ادمین (ADMIN) — احراز در سروِیس وب انجام می‌شود.
// این پوسته صرفاً نمایشگر امن است؛ هیچ منطق مالی یا رمزی داخل اپ ذخیره نمی‌شود.

@main
struct ChiziNiAdminApp: App {
    var body: some Scene {
        WindowGroup {
            ChiziNiAdminWebView()
                .ignoresSafeArea(.all, edges: .bottom)
        }
    }
}
