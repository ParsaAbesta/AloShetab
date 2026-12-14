// ─── پیام میز خدمات (v1.2): تکمیل کاتالوگ با الگوی آچاره/خدمت‌ازما — ۱۴۰۵/۰۹/۱۸ ──
//  • ۴۷ خدمت جدید در ۹ دسته (۵ دستهٔ تازه: موبایل و تبلت، امنیت و نظارت، نصب و راه‌اندازی،
//    دکوراسیون و بازسازی + تکمیل ساختمان/تاسیسات/خودرو/نظافت/دیجیتال)
//  • ۱۴۶ زیرشاخهٔ قیمت (ServiceDetail) — upsert بر اساس نام؛ بدون حذف رکورد
//  • idempotent و غیرمخرب؛ هیچ deleteMany ندارد
//  • داده: scripts/p25_data_14050918.json (الگوی دسته‌بندی achareh.co و khedmatazma.com)
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const db = new PrismaClient();
const ROOT = process.env.PROJECT_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'p25_data_14050918.json'), 'utf-8'));

async function main() {
  const meta = DATA.meta ?? {};
  console.log(`── میز خدمات (v1.2): تکمیل کاتالوگ با الگوی آچاره/خدمت‌ازما — ${meta.priceDate}`);

  // ۱) خدمات جدید — create در صورت نبود؛ موجود → فقط فیلدهای توصیفی بروز می‌شود (نرخ ادمین محفوظ)
  let created = 0, updated = 0;
  for (const s of DATA.services) {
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
        },
      });
      updated++;
    }
  }
  console.log(`services(achareh) → ${created} ساخته شد، ${updated} بروز شد`);

  // ۲) زیرشاخه‌های قیمت — upsert بر اساس نام خدمت والد + نام آیتم؛ بدون حذف
  let detNew = 0, detUpd = 0, detSame = 0;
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
          data: { serviceId: svc.id, nameFa: r.nameFa, nameEn: '', price: r.price, sortOrder: order, active: true },
        });
        detNew++;
      }
      order++;
    }
  }
  console.log(`serviceDetails(achareh) → ${detNew} جدید، ${detUpd} بروز، ${detSame} بدون تغییر`);

  // ۳) جمع‌بندی برای health
  const total = await db.service.count({ where: { active: true, edition: 'IRAN' } });
  console.log(`میز خدمات اکنون: ${total} خدمت فعال (نسخهٔ ایران)`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
