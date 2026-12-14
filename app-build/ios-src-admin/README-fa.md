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
