'use client';

// ─── پیام ۳۰ (۱۴۰۵/۰۹/۲۹): تصاویر واقعی کالاها (دستور مالک: «تصاویر کالاها افزوده شود») ───
// عکس‌های دسته‌ای در /public/goods-img (۱۷ دسته). نگاشت «دستهٔ فارسی کالا → عکس» با کلیدواژه‌ها؛
// اگر عکس دسته نبود یا لود نشد، همان کاشی هنری قبلی (ArtTile) نمایش داده می‌شود — هرگز تصویر خالی نمی‌ماند.
import { useState } from 'react';
import { ArtTile, subjectForProduct } from './artwork';

/** [کلیدواژهٔ دسته/نام، فایل عکس] — ترتیب مهم است (اولین تطبیق برنده) */
const CAT_IMG: [string, string][] = [
  ['مانیتور', 'monitor'], ['نمایشگر', 'monitor'],
  ['ماوس', 'mouse'], ['موس', 'mouse'],
  ['یخچال', 'fridge'], ['فریزر', 'fridge'], ['ساید', 'fridge'],
  ['لباسشویی', 'washer'], ['ظرفشویی', 'washer'],
  ['تلویزیون', 'tv'], ['سینما', 'tv'],
  ['کولر گازی', 'ac'], ['اسپلیت', 'ac'], ['کولر', 'ac'], ['سرمایش', 'ac'],
  ['بخاری', 'heater'], ['گرمایش', 'heater'], ['رادیاتور', 'heater'],
  ['پکیج', 'boiler'], ['آبگرمکن', 'boiler'], ['تاسیسات', 'boiler'],
  ['ابزار', 'tools'], ['دریل', 'tools'], ['مته', 'tools'],
  ['شبکه', 'network'], ['روتر', 'network'], ['مودم', 'network'], ['سوئیچ', 'network'],
  ['مداربسته', 'cctv'], ['دوربین', 'cctv'], ['امنیت', 'cctv'], ['نظارت', 'cctv'],
  ['لوازم خانگی', 'appliance'], ['آشپزخانه', 'appliance'], ['مایکروویو', 'appliance'], ['تصفیه', 'appliance'], ['جارو', 'appliance'],
  ['قطعات', 'hardware'], ['رم', 'hardware'], ['حافظه', 'hardware'], ['گرافیک', 'hardware'], ['پردازنده', 'hardware'], ['مادربرد', 'hardware'], ['SSD', 'hardware'], ['هارد', 'hardware'], ['پاور', 'hardware'], ['کیس', 'hardware'],
  ['جانبی', 'accessories'], ['هدفون', 'accessories'], ['پاوربانک', 'accessories'], ['شارژر', 'accessories'], ['کیف', 'accessories'], ['صفحه‌کلید', 'accessories'], ['کیبورد', 'accessories'], ['فلش', 'accessories'],
  ['کنسول', 'gaming'], ['گیمینگ', 'gaming'], ['پلی‌استیشن', 'gaming'], ['ایکس‌باکس', 'gaming'], ['دستهٔ بازی', 'gaming'], ['بازی', 'gaming'],
  ['پرینتر', 'office'], ['اسکنر', 'office'], ['اداری', 'office'], ['فکس', 'office'], ['بارکد', 'office'], ['صندوق', 'office'],
  ['موبایل', 'brand'], ['گوشی', 'brand'], ['تبلت', 'brand'], ['لپ‌تاپ', 'brand'], ['لپتاپ', 'brand'], ['نوت‌بوک', 'brand'], ['ساعت هوشمند', 'brand'], ['صوتی', 'brand'], ['صوتی‌تصویری', 'brand'],
];

export function goodsImgFor(category: string, name = ''): string | null {
  const hay = `${category} ${name}`;
  for (const [needle, img] of CAT_IMG) {
    if (hay.includes(needle)) return `/goods-img/${img}.jpg`;
  }
  return null;
}

/** تصویر کالا — عکس واقعی دسته؛ در نبود عکس/خطای لود، کاشی هنری قبلی */
export default function GoodsImage({ category, name, className = 'h-12 w-12' }: { category: string; name?: string; className?: string }) {
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const img = goodsImgFor(category, name);
  if (!img || failed[img]) {
    return <ArtTile subject={subjectForProduct(category)} className={className} />;
  }
  return (
    <img
      src={img}
      alt=""
      loading="lazy"
      decoding="async"
      className={`${className} shrink-0 rounded-xl border object-cover bg-white`}
      onError={() => setFailed((f) => ({ ...f, [img]: true }))}
    />
  );
}
