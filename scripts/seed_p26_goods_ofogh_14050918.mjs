// ─── پیام میز کالا (v1.2): تکمیل با الگوی انبار کامپیوتر افق + قیمت مرجع دیجی‌کالا — ۱۴۰۵/۰۹/۱۸ ──
//  • ۲۱ کالای جدید در ۵ دستهٔ تازه: قطعات لپ‌تاپ، قطعات کامپیوتر، لوازم جانبی، گیمینگ، لوازم اداری
//  • قیمت مرجع راستی‌آزمایی‌شده (دیجی‌کالا/ترب/تکنولایف/ایمالز) در refPrice + منبع و تاریخ
//  • موارد بدون منبع قطعی: priceStatus=PENDING_REVIEW تا تأیید ادمین در پنل (قیمت نمایشی = قیمت انبار برآوردی)
//  • نسخهٔ سایت به v1.2 ثبت می‌شود — idempotent و غیرمخرب؛ هیچ deleteMany ندارد
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const db = new PrismaClient();
const ROOT = process.env.PROJECT_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'p26_data_14050918.json'), 'utf-8'));

async function main() {
  const meta = DATA.meta ?? {};
  console.log(`── میز کالا (v1.2): الگوی انبار کامپیوتر افق + قیمت مرجع — ${meta.priceDate}`);

  let created = 0, updated = 0;
  for (const p of DATA.products) {
    const { key, ...row } = p;
    const exist = await db.product.findUnique({ where: { key } });
    const payload = {
      ...row,
      priceDate: meta.priceDate,
      priceUpdatedAt: new Date(),
      // قیمت‌های بدون منبع قطعی نباید رکورد تأییدشدهٔ ادمین را بی‌صدا بازنویسی کنند
      ...(exist?.priceStatus === 'ACTIVE' && row.priceStatus === 'PENDING_REVIEW'
        ? { price: exist.price, priceStatus: exist.priceStatus }
        : {}),
    };
    if (!exist) {
      await db.product.create({ data: { ...payload, key } });
      created++;
    } else {
      await db.product.update({ where: { key }, data: payload });
      updated++;
    }
  }
  console.log(`products(ofogh) → ${created} ساخته شد، ${updated} بروز شد`);

  // نسخهٔ سایت
  await db.setting.upsert({
    where: { key: 'VERSION' },
    update: { value: 'v1.2' },
    create: { key: 'VERSION', value: 'v1.2' },
  });
  const goods = await db.product.count({ where: { section: 'GOODS' } });
  console.log(`VERSION = v1.2 | میز کالا اکنون: ${goods} کالا (GOODS)`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
