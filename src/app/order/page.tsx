import type { Metadata } from 'next';
import Sofareshgir from '@/components/as/Sofareshgir';

/** ChiziNi Order v0.3 — مسیر رسمی برنامهٔ مستقل سفارش‌گیر
 *  اپ‌های اندروید (APK)، ویندوز و iOS مستقیم به همین مسیر اشاره می‌کنند؛
 *  یعنی «ثبت سفارش خارج از سایت» با همان موتور و فاکتور رسمی سرور چیزینی.
 *  بخش ثبت سفارش سایت هم (مسیر /sg) از همین برنامه استفاده می‌کند. */
export const metadata: Metadata = {
  title: 'ChiziNi Order — ثبت سفارش',
  description: 'برنامهٔ مستقل ثبت سفارش چیزینی: خدمات، ریزخدمات، کالا و هماهنگی‌ها با فاکتور رسمی روی سرور چیزینی + پرداخت آفلاین با اعلام کد پیگیری',
};

export default function OrderAppPage() {
  return (
    <main className="min-h-dvh bg-background">
      <Sofareshgir standalone />
    </main>
  );
}
