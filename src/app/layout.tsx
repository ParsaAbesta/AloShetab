import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const BASE = "https://aloshetab.ir";
const TITLE = "میز خدمات الوشتاب | Alo Shetab Service Desk";
const DESCRIPTION =
  "سفارش آنلاین خدمات فنی، خدماتی و تخصصی — از راه دور یا در محل مشتری. دسته‌بندی حرفه‌ای خدمات، قیمت‌گذاری شفاف، پرداخت امن شاپرک/شتاب، پیگیری با کد رهگیری و میز کالا با قیمت روز بازار.";

// پیام ۲۲ (سئو): دادهٔ ساختاریافته برای گوگل — Organization + WebSite + LocalBusiness
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${BASE}/#org`,
      name: "الوشتاب",
      alternateName: "Alo Shetab",
      url: BASE,
      logo: `${BASE}/icons/icon-512.png`,
      telephone: "+98-901-470-0109",
      email: "AloShetabOwner@Gmail.com",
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
      name: "میز خدمات الوشتاب",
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
  title: { default: TITLE, template: "%s | الوشتاب" },
  description: DESCRIPTION,
  keywords: [
    "الوشتاب", "میز خدمات", "میز کالا", "سفارش آنلاین خدمات", "خدمات در محل",
    "تعمیرات", "نظافت", "اسباب‌کشی", "دوربین مداربسته", "Alo Shetab",
  ],
  applicationName: "Alo Shetab",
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
    title: "الوشتاب",
  },
  alternates: {
    canonical: "/",
    languages: { "fa-IR": "/", "en-US": "/?lang=en&edition=WORLD" },
  },
  openGraph: {
    type: "website",
    url: BASE,
    siteName: "الوشتاب",
    title: TITLE,
    description: DESCRIPTION,
    locale: "fa_IR",
    alternateLocale: ["en_US"],
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "الوشتاب" }],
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
