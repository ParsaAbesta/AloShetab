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
