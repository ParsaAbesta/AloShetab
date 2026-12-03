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
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
