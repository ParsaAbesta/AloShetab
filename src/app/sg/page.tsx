import type { Metadata } from 'next';
import AsApp from '@/components/as/App';

/** ChiziNi Order (سفارش‌گیر SG) v0.3 — بخش ثبت سفارش سایت چیزینی
 *  برنامهٔ سفارش‌گیر با نام رسمی «ChiziNi Order» همین بخش را ارتقاء می‌دهد؛
 *  اپ‌های مستقل APK/Windows/iOS به مسیر /order اشاره می‌کنند و از منوی اصلی
 *  سایت («ChiziNi Order») هم در دسترس است. */
export const metadata: Metadata = {
  title: 'ChiziNi Order — سفارش‌گیر چیزینی',
  description: 'ثبت سفارش خدمات، ریزخدمات، کالا و هماهنگی‌ها با فاکتور رسمی روی سرور چیزینی + پرداخت آفلاین با اعلام کد پیگیری',
};

export default function SgPage() {
  return <AsApp initialView="sg" />;
}
