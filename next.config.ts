import type { NextConfig } from "next";
import path from "path";

// NEXT_CF=1 → ساخت برای Cloudflare Workers (مسیر OpenNext):
//  • خروجی standalone حذف می‌شود (آداپتر خودش worker.js می‌سازد)
//  • بهینه‌سازی تصویر غیرفعال می‌شود (sharp روی workerd اجرا نمی‌شود)
const isCF = process.env.NEXT_CF === "1";

const nextConfig: NextConfig = {
  ...(isCF ? {} : { output: "standalone" as const }),
  // خروجی standalone همیشه مسطح ساخته شود (مستقل از lockfile های مسیر والد)
  // تا دستور مستند DEPLOYMENT.md یعنی node .next/standalone/server.js همیشه معتبر بماند.
  ...(isCF ? {} : { outputFileTracingRoot: path.join(__dirname) }),
  ...(isCF ? { images: { unoptimized: true } } : {}),
  // پیام ۲۲ (سرعت): کش طولانی دارایی‌های ثابت + کش‌نشدن sw.js و manifest
  // پلن ۱۹ (۱۴۰۵/۰۹/۲۷): سرعت بالا آمدن سایت — هدر DNS-Prefetch + کش تصاویر برند/هدِر
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "X-DNS-Prefetch-Control", value: "on" }] },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] },
      { source: "/manifest.webmanifest", headers: [{ key: "Cache-Control", value: "public, max-age=3600" }] },
      { source: "/icons/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      { source: "/goods-img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] }, // پیام ۳۰: تصاویر کالاها — کش ۳۰ روزه
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/:icon.svg", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    ];
  },
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
