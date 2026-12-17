// ─── پیام ۲۷ (v11): تکمیل دیتابیس و قیمت‌گذاری ۱۴۰۵/۰۹/۱۵ ──────────────────
//  • ساخت هر ۱۰۴ خدمت کاتالوگ رسمی در صورت نبود + نام‌گذاری فارسی هوشمند + دسته/زیرشاخه آچاره
//  • ۸۳۴ زیرشاخهٔ قیمت (ServiceDetail) — upsert بر اساس نام؛ بدون حذف رکورد
//  • تأیید/اصلاح قیمت کالاها با مراجع ترب/ایمالز/تراست (۱۵ آذر) + اصلاح املا برند در میز محصولات
//  • تنظیمات: VERSION=v1.1 + SUPPORT_EMAIL دامنه‌دار + MIZKALA_OPENED_AT
//  • idempotent و غیرمخرب؛ هیچ deleteMany ندارد
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const db = new PrismaClient();
const ROOT = process.env.PROJECT_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'p24_data_14050915_v11.json'), 'utf-8'));

async function main() {
  const meta = DATA.meta ?? {};
  console.log(`── پیام ۲۷ (v11): تکمیل دیتابیس و قیمت‌گذاری ${meta.priceDate} — فاکتور ارزی مستند ${meta.factor}`);

  // ۱) خدمات کاتالوگ رسمی (۱۰۴) — ساخت در صورت نبود + بروزرسانی نام/توضیح/دسته
  let created = 0, updated = 0;
  for (const s of DATA.services104) {
    const { key, ...row } = s;
    const exist = await db.service.findUnique({ where: { key } });
    if (!exist) {
      await db.service.create({ data: { ...row, key, edition: 'IRAN', currency: 'IRT', sortOrder: 0 } });
      created++;
    } else {
      await db.service.update({
        where: { key },
        data: {
          nameFa: row.nameFa, nameEn: row.nameEn, descFa: row.descFa, descEn: row.descEn,
          icon: row.icon, remoteCapable: row.remoteCapable, category: row.category, subcategory: row.subcategory,
          active: true,
          // کارمزد/برآورد هوشمند فقط جایی که در داده تعریف شده — مقادیر ادمین دست‌نخورده می‌ماند
          ...(row.percentValue != null ? { percentValue: row.percentValue } : {}),
          ...(row.isMisc ? { isMisc: true } : {}),
        },
      });
      updated++;
    }
  }
  console.log(`services104 → ${created} ساخته شد، ${updated} بروز شد (نام فارسی هوشمند + دستهٔ آچاره)`);

  // ۲) زیرشاخه‌های قیمت (ServiceDetail) — upsert بر اساس نام خدمت والد + نام آیتم؛ بدون حذف
  let detUpd = 0, detNew = 0, detSame = 0;
  for (const [svcKey, rows] of Object.entries(DATA.details)) {
    const svc = await db.service.findUnique({ where: { key: svcKey } });
    if (!svc) { console.warn(`  ! خدمت ${svcKey} یافت نشد — زیرشاخه‌ها رد شدند`); continue; }
    const existing = await db.serviceDetail.findMany({ where: { serviceId: svc.id } });
    const byName = new Map(existing.map((d) => [d.nameFa, d]));
    let order = 0;
    for (const r of rows) {
      const cur = byName.get(r.nameFa);
      if (cur) {
        if (cur.price !== r.price || !cur.active) {
          await db.serviceDetail.update({ where: { id: cur.id }, data: { price: r.price, active: true, sortOrder: order } });
          detUpd++;
        } else detSame++;
      } else {
        await db.serviceDetail.create({
          data: { serviceId: svc.id, nameFa: r.nameFa, nameEn: r.nameEn ?? '', price: r.price, sortOrder: order, active: true },
        });
        detNew++;
      }
      order++;
    }
  }
  console.log(`serviceDetails → ${detNew} جدید، ${detUpd} بروز قیمت، ${detSame} بدون تغییر (۸۳۴ زیرشاخهٔ ۱۵ آذر)`);

  // ۳) کالاها — تأیید/اصلاح قیمت با مراجع ۱۵ آذر + اصلاح املا برند در میز محصولات
  let prodUpd = 0;
  for (const u of DATA.productUpdates) {
    const { key, note, ...row } = u;
    await db.product.updateMany({ where: { key }, data: { ...row, priceDate: meta.priceDate, priceUpdatedAt: new Date() } });
    prodUpd++;
  }
  const goods = await db.product.findMany({ where: { section: 'GOODS' } });
  for (const p of goods) {
    if (p.priceDate !== meta.priceDate) {
      await db.product.update({ where: { id: p.id }, data: { priceDate: meta.priceDate } });
      prodUpd++;
    }
  }
  // پیام ۲۹: یکدست‌سازی برند چیزی‌نی در میز محصولات (جایگزین بلوک قدیمی اصلاح املا پیام ۲۴)
  const own = await db.product.findMany({ where: { section: 'OWN' } });
  let ownFix = 0;
  // پیام ۲۹ (۱۴۰۵/۰۹/۲۷): یکدست‌سازی برند در تولیدات خودمان — هر املا/اثری از برند قدیمی
  // («ألو شتاب»/«الو شتاب»/«الوشتاب») به «چیزی‌نی» بازنویسی می‌شود؛ idempotent
  const OLD_BRANDS = ['ألو شتاب', 'الو شتاب', 'الوشتاب'];
  const NEW_BRAND = 'چیزی‌نی';
  const unbrand = (s) => OLD_BRANDS.reduce((acc, old) => acc.replaceAll(old, NEW_BRAND), s ?? '');
  for (const p of own) {
    const nameFa = unbrand(p.nameFa);
    const descFa = unbrand(p.descFa);
    const category = unbrand(p.category);
    const brand = unbrand(p.brand);
    if (nameFa !== p.nameFa || descFa !== p.descFa || category !== p.category || brand !== p.brand) {
      await db.product.update({ where: { id: p.id }, data: { nameFa, descFa, category, brand } });
      ownFix++;
    }
  }
  console.log(`products → ${prodUpd} بروز قیمت/تاریخ + ${ownFix} اصلاح املا برند (میز محصولات)`);

  // ۴) تنظیمات نسخه
  for (const [key, value] of Object.entries(DATA.settings)) {
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  console.log(`settings → VERSION=${DATA.settings.VERSION} + SUPPORT_EMAIL + MIZKALA_OPENED_AT`);
  console.log('── پایان پیام ۲۷ (v11) — بستهٔ داده idempotent اجرا شد');
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => db.$disconnect());
