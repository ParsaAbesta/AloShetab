# بیلدکیت iOS پنل همکار چیزی‌نی — ChiziNi Hamkar v1.1

پوستهٔ رسمی iOS «چیزی‌نی — پنل همکار» — نمایشگر امن WKWebView برای مسیر `/hamkar` با آدرس قابل‌تنظیم (`config.json`، فقط https).
بیلد نهایی iOS فقط روی مک ممکن است (Xcode 15+ / iOS 15+). این بسته همهٔ فایل‌های سورس آماده است.

## نقش‌های ورود
دو نقش: **همکار (HAMKAR)** و **معرف (MOAREF)** — احراز هویت و سطح دسترسی در سروِیس وب انجام می‌شود؛ این پوسته صرفاً نمایشگر امن است و هیچ منطق مالی یا رمزی داخل اپ ذخیره نمی‌شود.

## محتویات
| فایل | کارکرد |
|---|---|
| `ChiziNiHamkarApp.swift` | نقطهٔ ورود SwiftUI (`@main`) |
| `ChiziNiHamkarWebView.swift` | WKWebView — فقط دامنه‌های aloshetab.ir و chizini.ir؛ لینک بیرونی به Safari |
| `config.json` | آدرس پنل (`https://www.chizini.ir/hamkar` — همان الگوی APK اندروید) |
| `AppIcon-1024.png` | آیکون رسمی برند سه‌رنگ (سبز/بنفش/نارنجی) |

## گام‌های ساخت در Xcode (حدود ۱۰ دقیقه)
1. Xcode ← File ← New ← Project ← **iOS App** ← نام: `ChiziNiHamkar` ، Interface: **SwiftUI** ، Language: **Swift**.
2. دو فایل `ChiziNiHamkarApp.swift` و `ChiziNiHamkarWebView.swift` را داخل پروژه کپی کنید — فایل `ContentView.swift` پیش‌فرض را **حذف** کنید (تا تداخل `@main` پیش نیاید).
3. `config.json` را در ریشهٔ پروژه (Target Membership بزنید) اضافه کنید.
4. `AppIcon-1024.png` را در `Assets.xcassets ← AppIcon ← iOS 1024px` بگذارید.
5. Signing & Capabilities:
   - Bundle Identifier: `ir.chizini.hamkar`
   - Team: حساب Apple Developer خودتان (Personal Team هم برای تست رایگان و امضاینشده روی گوشی خودتان کافی است؛ انتشار App Store نیاز به اکانت ۹۹ دلاری دارد — مسیر TestFlight هم از همین اکانت انجام می‌شود).
   - Minimum Deployment: iOS 15
6. Info.plist نیازی به کلید خاصی ندارد (ATS روی https پیش‌فرض مجاز است). اگر بعداً ثبت GPS لازم شد، کلید `NSLocationWhenInUseUsageDescription` با توضیح فارسی اضافه کنید.
7. ← Run روی گوشی یا شبیه‌ساز. برای انتشار: Product ← Archive ← Distribute (TestFlight یا App Store).

## نکتهٔ آدرس
پس از انتقال DNS دامنه، فقط مقدار `url` در `config.json` را به `https://www.chizini.ir/hamkar` تغییر دهید و اپ را دوباره بسازید — فقط https مجاز است.

## نصب سریع بدون اپ‌استور (جایگزین PWA)
همکار می‌تواند همین حالا در Safari آدرس پنل را باز کند ← Share ← **Add to Home Screen** — اپ PWA با آیکون برند نصب می‌شود (بدون نیاز به اکانت توسعه‌دهنده). این مسیر برای شروع سریع توصیه می‌شود؛ بستهٔ Xcode برای حضور رسمی در App Store آماده است.
