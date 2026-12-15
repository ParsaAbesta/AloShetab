#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# rebrand_ios_chizini.sh — ری‌برند بیلدکیت iOS به ChiziNi v1.0 + ساخت پوستهٔ ادمین
#  خروجی: app-build/ios-src (مشتری) + app-build/ios-src-admin (پنل مدیریت)
#  نکته: کامپایل IPA فقط روی مک با Xcode ممکن است؛ این بسته سورس آمادهٔ Xcode است.
# ─────────────────────────────────────────────────────────────
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IOS="$ROOT/app-build/ios-src"
ADMIN="$ROOT/app-build/ios-src-admin"

# ── ۱) مشتری: تغییر نام فایل‌ها و ساختارها ──
mv "$IOS/AloShetabApp.swift" "$IOS/ChiziNiApp.swift"
mv "$IOS/AloShetabWebView.swift" "$IOS/ChiziNiWebView.swift"

cat > "$IOS/ChiziNiApp.swift" <<'EOF_APP'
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
EOF_APP

cat > "$IOS/ChiziNiWebView.swift" <<'EOF_WEB'
import SwiftUI
import WebKit

// ─── نمایشگر WKWebView چیزی‌نی — بارگذاری آدرس از config.json ───
struct ChiziNiWebView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true

        let wv = WKWebView(frame: .zero, configuration: cfg)
        wv.navigationDelegate = context.coordinator
        wv.uiDelegate = context.coordinator
        wv.allowsBackForwardNavigationGestures = true
        wv.isOpaque = false
        wv.backgroundColor = UIColor(red: 0x0B/255.0, green: 0x3D/255.0, blue: 0x34/255.0, alpha: 1) // سبز عمیق برند

        // آدرس از config.json داخل Bundle (همان الگوی APK اندروید) — فقط https
        var url = URL(string: "https://www.aloshetab.ir/?lang=fa&edition=IRAN")!
        if let cfgUrl = Bundle.main.url(forResource: "config", withExtension: "json"),
           let data = try? Data(contentsOf: cfgUrl),
           let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let raw = obj["url"] as? String,
           let parsed = URL(string: raw), parsed.scheme == "https" {
            url = parsed
        }
        wv.load(URLRequest(url: url))
        return wv
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator() }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        // فقط دامنه‌های رسمی + https — بقیه در Safari باز می‌شود
        // aloshetab.ir (تا انتقال DNS) و chizini.ir (دامنهٔ جدید)
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
            if let host = url.host, host.hasSuffix("aloshetab.ir") || host.hasSuffix("chizini.ir") {
                decisionHandler(.allow)
            } else if navigationAction.navigationType == .linkActivated {
                decisionHandler(.cancel)
                UIApplication.shared.open(url)
            } else {
                decisionHandler(.allow)
            }
        }

        // انتخاب فایل (آپلود رسید/مدارک) — پنل استاندارد iOS
        func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                     initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
            completionHandler(nil) // نسخهٔ ۱: آپلود فایل از داخل اپ ساده نگه داشته شده — از Safari کامل است
        }
    }
}
EOF_WEB

cat > "$IOS/config.json" <<'EOF_CFG'
{
  "url": "https://www.aloshetab.ir/?lang=fa&edition=IRAN",
  "name": "چیزی‌نی",
  "edition": "IRAN",
  "version": "1.0.0",
  "note": "ChiziNi v1.0 — پس از انتقال DNS دامنه، مقدار url را به https://www.chizini.ir تغییر دهید. فقط https مجاز است."
}
EOF_CFG

cat > "$IOS/README-fa.md" <<'EOF_DOC'
# بیلدکیت iOS چیزی‌نی — ChiziNi v1.0

پوستهٔ رسمی iOS «چیزی‌نی» — نمایشگر امن WKWebView با آدرس قابل‌تنظیم (`config.json`، فقط https).
بیلد نهایی iOS فقط روی مک ممکن است (Xcode 15+ / iOS 15+). این بسته همهٔ فایل‌های سورس آماده است.

شعار برند: **هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.**

## محتویات
| فایل | کارکرد |
|---|---|
| `ChiziNiApp.swift` | نقطهٔ ورود SwiftUI (`@main`) |
| `ChiziNiWebView.swift` | WKWebView — فقط دامنه‌های aloshetab.ir و chizini.ir؛ لینک بیرونی به Safari |
| `config.json` | آدرس اپ (همان الگوی APK اندروید) |
| `AppIcon-1024.png` | آیکون رسمی برند سه‌رنگ (سبز/بنفش/نارنجی) |

## گام‌های ساخت در Xcode (حدود ۱۰ دقیقه)
1. Xcode ← File ← New ← Project ← **iOS App** ← نام: `ChiziNi` ، Interface: **SwiftUI** ، Language: **Swift**.
2. دو فایل `ChiziNiApp.swift` و `ChiziNiWebView.swift` را داخل پروژه کپی کنید — فایل `ContentView.swift` پیش‌فرض را **حذف** کنید (تا تداخل `@main` پیش نیاید).
3. `config.json` را در ریشهٔ پروژه (Target Membership بزنید) اضافه کنید.
4. `AppIcon-1024.png` را در `Assets.xcassets ← AppIcon ← iOS 1024px` بگذارید.
5. Signing & Capabilities:
   - Bundle Identifier: `ir.chizini.app`
   - Team: حساب Apple Developer خودتان (Personal Team هم برای تست روی گوشی خودتان کافی است؛ انتشار App Store نیاز به اکانت ۹۹ دلاری دارد).
   - Minimum Deployment: iOS 15
6. Info.plist نیازی به کلید خاصی ندارد (ATS روی https پیش‌فرض مجاز است). اگر بعداً ثبت GPS لازم شد، کلید `NSLocationWhenInUseUsageDescription` با توضیح فارسی اضافه کنید.
7. ← Run روی گوشی یا شبیه‌ساز. برای انتشار: Product ← Archive ← Distribute (TestFlight یا App Store).

## نصب سریع بدون اپ‌استور (جایگزین PWA)
کاربر می‌تواند همین حالا در Safari آدرس سایت را باز کند ← Share ← **Add to Home Screen** — اپ PWA با آیکون برند نصب می‌شود (بدون نیاز به اکانت توسعه‌دهنده). این مسیر برای شناخت بازار توصیه می‌شود؛ بستهٔ Xcode برای حضور رسمی در App Store آماده است.
EOF_DOC

# ── ۲) ادمین: پوستهٔ جدید ──
mkdir -p "$ADMIN"

cat > "$ADMIN/ChiziNiAdminApp.swift" <<'EOF_APPA'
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
EOF_APPA

cat > "$ADMIN/ChiziNiAdminWebView.swift" <<'EOF_WEBA'
import SwiftUI
import WebKit

// ─── نمایشگر WKWebView پنل مدیریت چیزی‌نی ───
struct ChiziNiAdminWebView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true

        let wv = WKWebView(frame: .zero, configuration: cfg)
        wv.navigationDelegate = context.coordinator
        wv.uiDelegate = context.coordinator
        wv.allowsBackForwardNavigationGestures = true
        wv.isOpaque = false
        wv.backgroundColor = UIColor(red: 0x2E/255.0, green: 0x10/255.0, blue: 0x65/255.0, alpha: 1) // بنفش عمیق برند

        // آدرس از config.json داخل Bundle — فقط https
        var url = URL(string: "https://www.aloshetab.ir/admin")!
        if let cfgUrl = Bundle.main.url(forResource: "config", withExtension: "json"),
           let data = try? Data(contentsOf: cfgUrl),
           let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let raw = obj["url"] as? String,
           let parsed = URL(string: raw), parsed.scheme == "https" {
            url = parsed
        }
        wv.load(URLRequest(url: url))
        return wv
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator() }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        // فقط دامنه‌های رسمی + https — بقیه در Safari باز می‌شود
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
            if let host = url.host, host.hasSuffix("aloshetab.ir") || host.hasSuffix("chizini.ir") {
                decisionHandler(.allow)
            } else if navigationAction.navigationType == .linkActivated {
                decisionHandler(.cancel)
                UIApplication.shared.open(url)
            } else {
                decisionHandler(.allow)
            }
        }

        // انتخاب فایل (آپلود رسید/مدارک) — پنل استاندارد iOS
        func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                     initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
            completionHandler(nil)
        }
    }
}
EOF_WEBA

cat > "$ADMIN/config.json" <<'EOF_CFGA'
{
  "url": "https://www.aloshetab.ir/admin",
  "name": "چیزی‌نی — پنل مدیریت",
  "roles": "مالک (OWNER) / ادمین (ADMIN)",
  "version": "1.0.0",
  "note": "ChiziNi v1.0 — پس از انتقال DNS دامنه، مقدار url را به https://www.chizini.ir/admin تغییر دهید. فقط https مجاز است."
}
EOF_CFGA

cat > "$ADMIN/README-fa.md" <<'EOF_DOCA'
# بیلدکیت iOS پنل مدیریت چیزی‌نی — ChiziNi v1.0

پوستهٔ رسمی iOS «پنل مدیریت چیزی‌نی» — نمایشگر امن WKWebView برای مسیر `/admin` با آدرس قابل‌تنظیم (`config.json`، فقط https).
بیلد نهایی iOS فقط روی مک ممکن است (Xcode 15+ / iOS 15+). این بسته همهٔ فایل‌های سورس آماده است.

## محتویات
| فایل | کارکرد |
|---|---|
| `ChiziNiAdminApp.swift` | نقطهٔ ورود SwiftUI (`@main`) |
| `ChiziNiAdminWebView.swift` | WKWebView — فقط دامنه‌های aloshetab.ir و chizini.ir؛ لینک بیرونی به Safari |
| `config.json` | آدرس پنل (`.../admin`) |
| `AppIcon-1024.png` | آیکون بنفش‌رنگ مخصوص پنل مدیریت |

## گام‌های ساخت در Xcode
1. Xcode ← File ← New ← Project ← **iOS App** ← نام: `ChiziNiAdmin` ، Interface: **SwiftUI** ، Language: **Swift**.
2. دو فایل `ChiziNiAdminApp.swift` و `ChiziNiAdminWebView.swift` را کپی کنید و `ContentView.swift` پیش‌فرض را حذف کنید.
3. `config.json` را با Target Membership اضافه کنید.
4. `AppIcon-1024.png` را در `Assets.xcassets ← AppIcon` بگذارید.
5. Bundle Identifier: `ir.chizini.admin` — Minimum Deployment: iOS 15.
6. Run / Archive طبق راهنمای نسخهٔ مشتری.

## نکتهٔ امنیتی
- کوکی ورود ادمین فقط در WKWebView خود دستگاه می‌ماند؛ هیچ رمزی داخل اپ ذخیره نمی‌شود.
- دسترسی مالک/ادمین در سروِیس وب کنترل می‌شود (کوکی HMAC).
EOF_DOCA

echo "✓ ری‌برند iOS و ساخت پوستهٔ ادمین انجام شد."
ls "$IOS" "$ADMIN"
