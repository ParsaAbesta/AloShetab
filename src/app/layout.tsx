import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const BASE = "https://www.chizini.ir"; // تا انتقال DNS — پس از اتصال دومین، chizini.ir
const TITLE = "چیزی‌نی | بازارگاه خدمات و کالا — ChiziNi v1.5";
const DESCRIPTION =
  "بازارگاه خدمات و کالای چیزی‌نی — سفارش آنلاین خدمات فنی، خدماتی و تخصصی از راه دور یا در محل مشتری؛ میز کالا با قیمت روز بر پایهٔ میانهٔ فروشگاه‌های معتبر و حاشیهٔ شفاف ۵ تا ۸ درصد، ۲۰۰٬۰۰۰ تومان تخفیف خرید اول با کد معرف و ۴۰٪ سود برای معرف، نردبان وفاداری برنزی تا پلاتینیوم، اشتراک چیزینی+، درگاه پرداخت واقعی و پیگیری با کد رهگیری. هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.";

// پیام ۲۲ (سئو): دادهٔ ساختاریافته برای گوگل — Organization + WebSite + LocalBusiness
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${BASE}/#org`,
      name: "چیزی‌نی",
      alternateName: "ChiziNi",
      slogan: "هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.",
      url: BASE,
      logo: `${BASE}/icons/icon-512.png`,
      telephone: "+98-901-470-0109",
      email: "info@chizini.ir",
    },
    {
      "@type": "WebSite",
      "@id": `${BASE}/#site`,
      url: BASE,
      name: TITLE,
      inLanguage: ["fa-IR", "en-US"],
      publisher: { "@id": `${BASE}/#org` },
    },
    {
      "@type": "LocalBusiness",
      "@id": `${BASE}/#business`,
      name: "بازارگاه خدمات و کالای چیزی‌نی",
      image: `${BASE}/icons/icon-512.png`,
      url: BASE,
      telephone: "+98-901-470-0109",
      priceRange: "$$",
      areaServed: "IR",
      currenciesAccepted: "IRR",
      paymentAccepted: "Cash, Shetab/Shaparak",
    },
    // سئو (پلن ۱۹، ۱۴۰۵/۰۹/۲۷): دادهٔ ساختاریافتهٔ پرسش‌های متداول + جبران خدمات
    {
      "@type": "FAQPage",
      "@id": `${BASE}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "تخفیف کد معرف چیزی‌نی چقدر است؟",
          acceptedAnswer: {
            "@type": "Answer",
            text: "با کد معرف (کد ملی معرف یا کد همکار/معرف)، ۲۰۰٬۰۰۰ تومان تخفیف روی اولین خرید اعمال می‌شود؛ تخفیف‌های بعدی برحسب سقف‌های وفاداری (مشتری و مشتری همکار) است.",
          },
        },
        {
          "@type": "Question",
          name: "معرف در چیزی‌نی چقدر درآمد می‌گیرد؟",
          acceptedAnswer: {
            "@type": "Answer",
            text: "حق معرف = ۵۰٪ سود خالص چیزی‌نی از هر خرید معرفی‌شده (خدمات یا کالا)، به‌علاوه پورسانت حجمی و پاداش دوره‌ای هر ۵ فاکتور؛ در کیف پول پنل معرف ثبت و پس از تائید واریز می‌شود.",
          },
        },
        {
          "@type": "Question",
          name: "قیمت کالاها در میز کالا چگونه تعیین می‌شود؟",
          acceptedAnswer: {
            "@type": "Answer",
            text: "قیمت پایهٔ هر کالا برابر میانهٔ قیمت فروشگاه‌های معتبر است و به‌صورت خودکار با نوسان بازار بروزرسانی می‌شود؛ حاشیهٔ پلتفرم شفاف ۵ تا ۸ درصد و هزینهٔ ارسال واقعی است — ترکیب قیمت، پیش از پرداخت ردیف‌به‌ردیف نمایش داده می‌شود.",
          },
        },
        {
          "@type": "Question",
          name: "سهم همکار انجام‌دهنده خدمات چقدر است؟",
          acceptedAnswer: {
            "@type": "Answer",
            text: "سهم همکار انجام‌دهنده ۶۶٪ از مبلغ کل دریافتی اجرت انجام آن خدمت است؛ همین مبلغ در پنل همکار نمایش داده و تسویه می‌شود.",
          },
        },
      ],
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: { default: TITLE, template: "%s | چیزی‌نی" },
  description: DESCRIPTION,
  keywords: [
    "چیزی‌نی", "ChiziNi", "چیزی نی", "بازارگاه خدمات", "میز خدمات", "میز کالا", "سفارش آنلاین خدمات", "خدمات در محل",
    "تعمیرات", "نصب و راه‌اندازی", "دوربین مداربسته", "ترمینال بازار", "جذب همکار", "پنل همکار", "پنل معرف", "کد معرف", "درآمد با معرفی",
    "تخفیف خرید اول", "۲۰۰ هزار تومان تخفیف", "قیمت روز کالا", "حاشیهٔ شفاف", "نردبان وفاداری", "چیزینی+", "درگاه پرداخت واقعی", "هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.",
  ],
  applicationName: "ChiziNi",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "چیزی‌نی",
  },
  alternates: {
    canonical: "/",
    languages: { "fa-IR": "/", "en-US": "/?lang=en&edition=WORLD" },
  },
  openGraph: {
    type: "website",
    url: BASE,
    siteName: "چیزی‌نی | ChiziNi",
    title: TITLE,
    description: DESCRIPTION,
    locale: "fa_IR",
    alternateLocale: ["en_US"],
    images: [{ url: "/brand/hero.png", width: 1344, height: 768, alt: "چیزی‌نی — بازارگاه خدمات و کالا" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/brand/hero.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  category: "services",
};

export const viewport: Viewport = {
  themeColor: "#177a67",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        {/* سرعت بارگذاری (درخواست مالک ۱۴۰۵/۰۹/۲۷): پیش‌اتصال به مبدأهای دانلود بسته‌ها */}
        <link rel="preconnect" href="https://github.com" />
        <link rel="preconnect" href="https://objects.githubusercontent.com" />
        <link rel="dns-prefetch" href="https://github.com" />
      </head>
      <body className="antialiased bg-background text-foreground min-h-screen flex flex-col">
        {children}
        <Toaster />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
