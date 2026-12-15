import type { MetadataRoute } from 'next';

// پیام ۲۲ (سئو): سایت‌مپ رسمی — در Google Search Console ثبت می‌شود
export const dynamic = 'force-static';

const BASE = 'https://www.chizini.ir';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: BASE,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      // سفارش‌گیر (SG) v0.2 — ثبت سفارش خدمات و ریزخدمات با فاکتور
      url: `${BASE}/sg`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      // جذب همکار — کد معرف و پورسانت (v1.0.1)
      url: `${BASE}/join`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      // پنل همکار و معرف — v1.0.1
      url: `${BASE}/hamkar`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.6,
    },
  ];
}
