// ─── پیام ۲۳ (v5.3): دسته‌بندی خدمت‌ازما/آچاره + زیرشاخه، انتقال نرم‌افزارها به میز خدمات،
//     کالاهای جدید با قیمت واقعی آذر ۱۴۰۵، میز محصولات (تولیدات خودمان) ──
//  • دسته‌ها: ۱۲ دسته (۱۱ دستهٔ خدمت‌ازما + «سایر») + زیرشاخهٔ آچاره برای هر خدمت
//  • نرخ‌ها: مقادیر قطعی ۱۴۰۵/۰۹/۱۴ (تعدیل ۹٫۲۷٪ مستند) + اجرت ۶ خدمت جدید + نرم‌افزارها
//  • کالاهای sw-* (نرم‌افزار) غیرفعال می‌شوند — همان‌ها به‌عنوان خدمت sws-* در میز خدمات‌اند
//  • میز محصولات (section='OWN'): تولیدات خودمان — رایگان، تحویل دیجیتال
//  • idempotent و غیرمخرب؛ هر دیپلوی مقادیر قطعی را می‌نویسد
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const db = new PrismaClient();
const ROOT = process.env.PROJECT_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'p23_data_14050914.json'), 'utf-8'));

async function main() {
  const meta = DATA.meta ?? {};
  console.log(`── پیام ۲۳: دسته‌بندی خدمت‌ازما/آچاره + قیمت‌های ${meta.priceDate}`);

  // ۱) دسته + زیرشاخه برای همهٔ خدمات ایران
  let catCount = 0;
  for (const [key, v] of Object.entries(DATA.serviceCats)) {
    const r = await db.service.updateMany({ where: { key, edition: 'IRAN' }, data: { category: v.category, subcategory: v.subcategory } });
    catCount += r.count;
  }
  console.log(`categories → ۱۲ دسته + زیرشاخه: ${catCount} خدمت بروز شد`);

  // ۲) نرخ‌های قطعی خدمات (تومان)
  let rateCount = 0;
  const missing = [];
  for (const [key, baseRate] of Object.entries(DATA.serviceRates)) {
    const r = await db.service.updateMany({ where: { key, edition: 'IRAN' }, data: { baseRate } });
    if (r.count === 0) missing.push(key);
    rateCount += r.count;
  }
  console.log(`service rates → ${rateCount} نرخ بروز شد${missing.length ? ` (جدید/یافت‌نشده: ${missing.length} کلید — با مرحلهٔ ۳ ساخته می‌شوند)` : ''}`);

  // ۳) خدمات جدید (نرم‌افزارهای منتقل‌شده + خدمات آذر ۱۴۰۵)
  let svcCreated = 0;
  for (const row of DATA.newServices) {
    const { key, ...data } = row;
    await db.service.upsert({
      where: { key },
      update: { baseRate: data.baseRate, category: data.category, subcategory: data.subcategory, active: true },
      create: { ...data, key, edition: 'IRAN', currency: 'IRT', active: true },
    });
    svcCreated++;
  }
  console.log(`new services → ${svcCreated} خدمت (نرم‌افزار به میز خدمات منتقل شد)`);

  // ۴) غیرفعال‌سازی کالاهای نرم‌افزاری — از میز کالا حذف، در میز خدمات‌اند
  let deact = 0;
  for (const key of DATA.deactivateProductKeys) {
    const r = await db.product.updateMany({ where: { key }, data: { active: false } });
    deact += r.count;
  }
  console.log(`software products deactivated: ${deact}`);

  // ۵) کالاها — upsert کامل (خرید ارزان‌ترین انبار / فروش هم‌تراز مرجع معتبر)
  let prodCount = 0;
  for (const p of DATA.products) {
    const { key, ...row } = p;
    const priceFields = {
      price: row.price, basePrice: row.basePrice, baseSource: row.baseSource,
      priceDate: row.priceDate, refPrice: row.refPrice, refSource: row.refSource,
      priceStatus: row.priceStatus, priceUpdatedAt: new Date(), active: true,
      // پیام ۲۹ (۱۴۰۵/۰۹/۲۷): نام‌ها و توضیحات رکوردهای موجود هم بروز شوند —
      // برند یکدست چیزی‌نی در رکوردهای قدیمی (اپ‌های خودمان) بدون این، بروز نمی‌شد
      nameFa: row.nameFa, nameEn: row.nameEn, descFa: row.descFa, descEn: row.descEn,
    };
    await db.product.upsert({
      where: { key },
      update: priceFields,
      create: { ...row, key, priceUpdatedAt: new Date() },
    });
    prodCount++;
  }
  console.log(`products → ${prodCount} کالا/محصول ثبت شد (میز کالا + میز محصولات)`);

  // ۶) تنظیمات
  await db.setting.upsert({
    where: { key: 'MIZKALA_OPENED_AT' },
    update: { value: meta.priceDate ?? '1405/09/14' },
    create: { key: 'MIZKALA_OPENED_AT', value: meta.priceDate ?? '1405/09/14' },
  });

  const totalMargin = DATA.products.filter((p) => p.section !== 'OWN').reduce((s, p) => s + (p.price - p.basePrice), 0);
  console.log(`total displayed goods margin: ${totalMargin.toLocaleString('en-US')} تومان`);
  console.log('OK — پیام ۲۳ کامل شد');
}

main()
  .catch((e) => { console.error('SEED_P23_FAIL:', e); process.exitCode = 1; })
  .finally(() => db.$disconnect());
