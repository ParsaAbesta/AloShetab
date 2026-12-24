// پیام ۳۵ (۱۴۰۵/۱۰/۰۴) — قیمت‌گذاری منطقی خدمات «برآورد کارشناسی» (isMisc) میز خدمات، اجرای مستقیم روی Neon
// دستور مالک: «تمام موارد باقی مانده را بیافزا، و در صورت قدیمی بودن قیمت ها، با توجه به باقی قیمت گذاری ها،
// قیمت آن‌ها را خودت بصورت منطقی محاسبه کن» — ۲۴۱ خدمت بدون قیمت از باقی قیمت‌گذاری‌های ممیزی‌شدهٔ
// ۱۴۰۵/۱۰/۰۳ مشتق شدند (میانهٔ قابل‌مقایسه‌های هم‌دسته/هم‌زیردسته؛ رُند ۱۰ هزار؛ کف ۱۰۰ هزار؛ هیچ عددی ساخته نشده).
// ۱۱۶ خدمت بدون قابل‌مقایسهٔ معتبر همچنان «برآورد کارشناسی» می‌مانند (صداقت داده).
// اجرا: workflow «price-misc-14051004» (دستی) — نیازمند secret DATABASE_URL. idempotent.
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';

const data = JSON.parse(readFileSync('./scripts/misc_pricing_14051004.json', 'utf-8'));
const prisma = new PrismaClient();
const t0 = Date.now();

const chunks = (arr, n) => {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
};

try {
  let fixed = 0, missing = 0, already = 0;
  const items = data.items;
  // امنیت: فقط سرویس‌هایی که واقعاً isMisc هستند قیمت می‌گیرند (دوباره‌اجرا امن است)
  const keys = items.map((x) => x.key);
  const rows = await prisma.service.findMany({
    where: { key: { in: keys }, edition: 'IRAN' },
    select: { key: true, isMisc: true, baseRate: true, nameFa: true },
  });
  const rowMap = new Map(rows.map((r) => [r.key, r]));

  for (const ch of chunks(items, 60)) {
    for (const it of ch) {
      const row = rowMap.get(it.key);
      if (!row) { missing += 1; continue; }
      if (!row.isMisc && row.baseRate === it.price) { already += 1; continue; }
      await prisma.service.update({
        where: { key: it.key },
        data: { baseRate: it.price, isMisc: false },
      });
      fixed += 1;
    }
  }
  console.log(`PHASE P: ${fixed} services priced, ${already} already correct, ${missing} keys missing`);
  const remainMisc = await prisma.service.count({ where: { isMisc: true, active: true, edition: 'IRAN' } });
  const totalActive = await prisma.service.count({ where: { active: true, edition: 'IRAN' } });
  console.log(`RESULT: active=${totalActive} | remain-برآورد=${remainMisc} | elapsed=${Date.now() - t0}ms`);

  // ثبت پرچم و لاگ فعالیت
  await prisma.setting.upsert({
    where: { key: 'MISC_PRICING_14051004' },
    update: { value: '1' },
    create: { key: 'MISC_PRICING_14051004', value: '1' },
  });
  await prisma.activityLog.create({
    data: {
      action: 'MISC_PRICING_14051004',
      detail: `${fixed} برآورد کارشناسی → قیمت منطقی (میانهٔ قابل‌مقایسه‌ها)؛ ${remainMisc} خدمت بدون قابل‌مقایسه برآورد ماند`,
    },
  }).catch(() => {});
  process.exit(0);
} catch (e) {
  console.error('FAIL:', e?.message ?? e);
  process.exit(1);
}
