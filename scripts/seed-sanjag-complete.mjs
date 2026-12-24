// پیام ۳۳ (۱۴۰۵/۱۰/۰۳) — seed یک‌بارمصرفِ کامل‌سازی میز خدمات با درخت سنجاق، اجرای مستقیم روی Neon
// (در Cloudflare Worker نوشتنِ انبوه به سقف منابع می‌خورد؛ این اسکریپت همان منطق bootstrap گام ۷ه را
//  خارج از Worker اجرا می‌کند و در پایان پرچم SANJAG_CATALOG_COMPLETE_14051003 را می‌گذارد.)
// اجرا: workflow «seed-sanjag-complete-14051003» (دستی) — نیازمند secret DATABASE_URL.
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';

const data = JSON.parse(readFileSync('./scripts/sanjag_complete_14051003.json', 'utf-8'));
const prisma = new PrismaClient();
const t0 = Date.now();

const chunks = (arr, n) => {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
};

try {
  // فاز A — اصلاح ۱۳۹ نرخ موجود
  let fixedR = 0, missingR = 0;
  for (const f of data.fixes) {
    const r = await prisma.service.updateMany({ where: { key: f.key }, data: { baseRate: Math.max(0, f.rate ?? f.baseRate ?? 0) } });
    if (r.count > 0) fixedR += 1; else missingR += 1;
  }
  console.log(`PHASE A: ${fixedR} rates fixed, ${missingR} keys missing`);

  // فاز B — ۷۶۰ خدمت جدید (موجودها رد می‌شوند)
  const newKeys = data.new_services.map((x) => x.key);
  const existRows = await prisma.service.findMany({ where: { key: { in: newKeys } }, select: { key: true } });
  const existKeys = new Set(existRows.map((r) => r.key));
  const svcRows = data.new_services.filter((x) => !existKeys.has(x.key)).map((x) => ({
    key: x.key, nameFa: x.nameFa, nameEn: x.nameEn || '',
    descFa: x.descFa, descEn: 'Per sanjagh.pro full tree — Dey 1405', icon: x.icon,
    baseRate: x.baseRate, remoteCapable: x.remote ?? x.remoteCapable ?? false, isMisc: x.isMisc,
    category: x.category ?? x.cat, subcategory: x.subcategory ?? x.sub, active: true, edition: 'IRAN', currency: 'IRT',
    sortOrder: 300,
  }));
  let madeS = 0;
  for (const ch of chunks(svcRows, 200)) {
    const r = await prisma.service.createMany({ data: ch });
    madeS += r.count;
  }
  console.log(`PHASE B: ${madeS} services created (${svcRows.length} candidates, ${existKeys.size} already present)`);

  // فاز B2 — هم‌ترازسازی فیلدهای خدماتی موجود (دسته/زیردسته/ریموت/نام‌ان) — idempotent
  let fixedS = 0;
  for (const x of data.new_services) {
    if (!existKeys.has(x.key)) continue;
    const r = await prisma.service.updateMany({
      where: { key: x.key },
      data: {
        category: x.category ?? x.cat,
        subcategory: x.subcategory ?? x.sub,
        remoteCapable: x.remote ?? x.remoteCapable ?? false,
        nameEn: x.nameEn || '',
        descEn: 'Per sanjagh.pro full tree — Dey 1405',
      },
    });
    fixedS += r.count;
  }
  console.log(`PHASE B2: ${fixedS} existing services field-aligned`);

  // فاز C — ریزجزئیات (همنام‌های موجود رد می‌شوند)
  const detKeys = [...new Set(data.details.map((d) => d.serviceKey))];
  const keyRows = await prisma.service.findMany({ where: { key: { in: detKeys } }, select: { id: true, key: true } });
  const keyId = new Map(keyRows.map((r) => [r.key, r.id]));
  const ids = [...new Set(keyRows.map((r) => r.id))];
  const have = new Set();
  for (const idCh of chunks(ids, 150)) {
    const rowsD = await prisma.serviceDetail.findMany({ where: { serviceId: { in: idCh } }, select: { serviceId: true, nameFa: true } });
    for (const r of rowsD) have.add(`${r.serviceId}::${r.nameFa.trim()}`);
  }
  const detRows = [];
  for (const d of data.details) {
    const sid = keyId.get(d.serviceKey);
    if (!sid) continue;
    const nk = `${sid}::${d.nameFa.trim()}`;
    if (have.has(nk)) continue;
    have.add(nk);
    detRows.push({ serviceId: sid, nameFa: d.nameFa, nameEn: '', price: Math.max(0, d.price), sortOrder: 100 });
  }
  let madeD = 0;
  for (const ch of chunks(detRows, 300)) {
    const r = await prisma.serviceDetail.createMany({ data: ch });
    madeD += r.count;
  }
  console.log(`PHASE C: ${madeD} details created (${detRows.length} candidates)`);

  // فاز D — غیرفعال‌سازی قدیمی‌ها + پرچم پایانی + گزارش
  const legacyOff = await prisma.service.updateMany({
    where: { edition: 'IRAN', active: true, key: { not: { startsWith: 't1405-' } } },
    data: { active: false },
  });
  const totalActive = await prisma.service.count({ where: { active: true, edition: 'IRAN' } });
  const totalDet = await prisma.serviceDetail.count();
  await prisma.setting.upsert({ where: { key: 'SANJAG_CATALOG_COMPLETE_14051003' }, update: { value: '1' }, create: { key: 'SANJAG_CATALOG_COMPLETE_14051003', value: '1' } });
  await prisma.setting.upsert({ where: { key: 'SANJAG_CATALOG_COMPLETE_PROGRESS' }, update: { value: '9999' }, create: { key: 'SANJAG_CATALOG_COMPLETE_PROGRESS', value: '9999' } });
  await prisma.activityLog.create({
    data: {
      actor: 'SYSTEM',
      action: 'تکمیل کامل میز خدمات با درخت سنجاق (۱۴۰۵/۱۰/۰۳) — پیام ۳۳ (اجرای مستقیم روی Neon)',
      detail: `${fixedR} نرخ موجود اصلاح شد | ${madeS} خدمت جدید از ${data.new_services.length} قلم درخت سنجاق | ${madeD} ریزجزئیات افزوده (${totalDet} در کل) | ${legacyOff.count} خدمت قدیمی غیرفعال | مجموع خدمات فعال: ${totalActive} | منبع: crawl ۷۵۵ صفحهٔ sanjagh.pro — ۳ دی ۱۴۰۵`,
    },
  });
  console.log(`PHASE D: legacy off=${legacyOff.count} | TOTAL ACTIVE SERVICES=${totalActive} | TOTAL DETAILS=${totalDet}`);
  console.log(`DONE in ${Math.round((Date.now() - t0) / 1000)}s`);
} catch (e) {
  console.error('SEED FAILED:', e);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
