// ─── پیام ۲۲ (v5.2): بروزرسانی دسته‌بندی میز خدمات + نرخ‌های ۱۴۰۵/۰۹/۱۴ + قیمت خرید/فروش میز کالا ──
// «میز خدمات را مانند آچاره و خدمت‌ازما دسته‌بندی کن» + «قیمت‌ها را با توجه به ۱۴۰۵/۰۹/۱۴ بروز کن»
//  • دسته‌ها: ۲۱ → ۱۴ دسته (الگوی آچاره/خدمت‌ازما) — فقط تغییر category، هیچ خدمتی حذف نمی‌شود
//  • نرخ خدمات: تعدیل ۹٫۲۷٪ از ۱۴۰۵/۰۸/۲۴ تا ۱۴۰۵/۰۹/۱۴ بر پایهٔ نرخ دلار TGJU
//    (۲۶۹٬۱۰۵ → ۲۹۴٬۰۵۰ تومان) + اصلاح خطای ۱۰برابری «پرستار بیمار (شیفت ۸ ساعت)»
//  • کالاها: قیمت خرید = ارزان‌ترین منبع واقعی یافت‌شده (آذر ۱۴۰۵)، قیمت فروش = هم‌تراز
//    فروشگاه مرجع معتبر؛ همه با منبع و تاریخ ثبت می‌شود — هیچ عدد ساختگی نوشته نمی‌شود
//  • idempotent: اجرای مکرر همان مقادیر ثابت را می‌نویسد (ضرب انباشته ندارد)
//  • غیرمخرب: برخلاف seed104 هیچ رکوردی delete نمی‌شود؛ برای re-seed کامل، متغیر
//    مخزن SEED_FULL=1 لازم است (seed104 در دیپلوی معمولی اجرا نمی‌شود)
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const db = new PrismaClient();
const ROOT = process.env.PROJECT_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'p22_data_14050914.json'), 'utf-8'));

async function main() {
  const meta = DATA.meta ?? {};
  console.log(`── پیام ۲۲: قیمت‌های ${meta.priceDate} — تعدیل ${(Number(meta.factor) * 100).toFixed(2)}٪ (دلار ${meta.dollarAban24Toman} → ${meta.dollarAzar14Toman} تومان)`);

  // ۱) دسته‌های جدید — ۱۴ دسته (الگوی آچاره/خدمت‌ازما)
  let catCount = 0;
  for (const [prefix, category] of Object.entries(DATA.categories)) {
    const where = prefix === 'misc'
      ? { key: 'misc', edition: 'IRAN' }
      : { key: { startsWith: prefix }, edition: 'IRAN' };
    const r = await db.service.updateMany({ where, data: { category } });
    catCount += r.count;
  }
  console.log(`categories → ۱۴ دسته: ${catCount} خدمت بروزرسانی شد`);

  // ۲) نرخ‌های بروز خدمات (تومان — مقادیر قطعی/ضرب‌نشدنی)
  let rateCount = 0;
  const missing = [];
  for (const [key, baseRate] of Object.entries(DATA.serviceRates)) {
    const r = await db.service.updateMany({ where: { key, edition: 'IRAN' }, data: { baseRate } });
    if (r.count === 0) missing.push(key);
    rateCount += r.count;
  }
  console.log(`service rates → ${rateCount} نرخ بروز شد${missing.length ? ` (یافت‌نشده: ${missing.join(',')})` : ''}`);

  // ۳) کالاها — upsert کامل (خرید ارزان‌ترین انبار / فروش هم‌تراز مرجع معتبر)
  let prodCount = 0;
  for (const p of DATA.products) {
    const { key, ...row } = p;
    const priceFields = {
      price: row.price, basePrice: row.basePrice, baseSource: row.baseSource,
      priceDate: row.priceDate, refPrice: row.refPrice, refSource: row.refSource,
      priceStatus: row.priceStatus, priceUpdatedAt: new Date(),
    };
    await db.product.upsert({
      where: { key },
      update: priceFields,
      create: { ...row, key, priceUpdatedAt: new Date() },
    });
    prodCount++;
  }
  console.log(`products → ${prodCount} کالا با قیمت خرید/فروش ۱۴۰۵/۰۹/۱۴ ثبت شد`);

  // ۴) ثبت وضعیت در تنظیمات (برای نمایش در پنل ادمین؛ کلید اصلی در constants.ts است)
  await db.setting.upsert({
    where: { key: 'MIZKALA_OPENED_AT' },
    update: { value: meta.priceDate ?? '1405/09/14' },
    create: { key: 'MIZKALA_OPENED_AT', value: meta.priceDate ?? '1405/09/14' },
  });

  // ۵) گزارش حاشیهٔ خرید/فروش (فقط لاگ — برای شفافیت ادمین)
  const totalMargin = DATA.products.reduce((s, p) => s + (p.price - p.basePrice), 0);
  console.log(`total displayed margin: ${totalMargin.toLocaleString('en-US')} تومان`);
  console.log('OK — پیام ۲۲ کامل شد');
}

main()
  .catch((e) => { console.error('SEED_P22_FAIL:', e); process.exitCode = 1; })
  .finally(() => db.$disconnect());
