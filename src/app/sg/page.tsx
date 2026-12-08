import type { Metadata } from 'next';
import AsApp from '@/components/as/App';

/** سفارش‌گیر (SG) v0.2 — مسیر مستقل ثبت سفارش
 *  اپ اندروید/ویندوز/iOS و تبلیغات می‌توانند مستقیم به این مسیر اشاره کنند؛
 *  از منوی اصلی سایت («سفارش‌گیر») هم در دسترس است. */
export const metadata: Metadata = {
  title: 'سفارش‌گیر — الو شتاب',
  description: 'ثبت سفارش خدمات، ریزخدمات، کالا و هماهنگی‌ها با فاکتور رسمی روی سرور الو شتاب',
};

export default function SgPage() {
  return <AsApp initialView="sg" />;
}
