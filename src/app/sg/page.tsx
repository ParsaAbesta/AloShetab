import { redirect } from 'next/navigation';

/** ChiziNi Order — مسیر /sg به /order منتقل شد (پیام ۳۰ — ۱۴۰۵/۰۹/۲۹)
 *  منوی سایت فقط یک «ثبت سفارش» دارد و کل سایت از موتور ChiziNi Order استفاده می‌کند؛
 *  لینک‌های قدیمی /sg (سفارش‌گیر) به همین مسیر رسمی هدایت می‌شوند. */
export default function SgPage() {
  redirect('/order');
}
