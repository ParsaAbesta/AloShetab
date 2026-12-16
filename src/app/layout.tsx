import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const BASE = "https://www.chizini.ir"; // تا انتقال DNS — پس از اتصال دومین، chizini.ir
const TITLE = "چیزی‌نی | بازارگاه خدمات و کالا — ChiziNi v1.0.1";
const DESCRIPTION =
  "بازارگاه خدمات و کالای چیزی‌نی — سفارش آنلاین خدمات فنی، خدماتی و تخصصی از راه دور یا در محل مشتری؛ میز کالا با قیمت روز و ۱٬۰۰۰ تومان ارزان‌تر از دیجی‌کالا، پرداخت امن شاپرک/شتاب، پیگیری با کد رهگیری و ترمینال بازار. هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.";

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
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: { default: TITLE, template: "%s | چیزی‌نی" },
  description: DESCRIPTION,
  keywords: [
    "چیزی‌نی", "ChiziNi", "چیزی نی", "بازارگاه خدمات", "میز خدمات", "میز کالا", "سفارش آنلاین خدمات", "خدمات در محل",
    "تعمیرات", "نصب و راه‌اندازی", "دوربین مداربسته", "ترمینال بازار", "جذب همکار", "پنل همکار", "کد معرف", "درآمد با معرفی", "هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.",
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
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "چیزی‌نی" }],
  },
  twitter: {
    card: "summary",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/icons/icon-512.png"],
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
