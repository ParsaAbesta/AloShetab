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

  // ─── پیام ۲۸: بروزرسانی قیمت ۷ کالای کهنهٔ میز کالا (استعلام وب ۱۴۰۵/۰۹/۲۶) ──
  //  • قیمت‌های کهنه با priceDate قدیمی (< ۱۴۰۵/۰۸/۱۰) از فهرست عمومی حذف می‌شدند
  //  • منابع: دیجی‌کالا/ترب/زوبین/پی‌اس‌پرو — هم‌روال با scripts/reprice_goods_14050926.mjs
  //  • idempotent و غیرمخرب — در هر اجرا فقط مقادیر هم‌تراز می‌شوند
  const REPRICE_DATE = '1405/09/26';
  const REPRICE_SOURCE = 'استعلام وب ۱۴۰۵/۰۹/۲۶ — دیجی‌کالا/ترب/زوبین/پی‌اس‌پرو';
  const REPRICE_14050926 = [
    ['t1405-p007', 168000000, 179000000, 'A56 12/256 — دیجی‌کالا ۱۷۸٬۸م، دیوار ۱۷۵م'],
    ['t1405-p010', 225000000, 240000000, 'iPhone 16 128 — ترب ارزان‌ترین فروشگاه ۲۳۹٬۱م'],
    ['t1405-p014', 290000000, 315000000, 'TUF A15 RTX4050 — ترب ارزان‌ترین ۳۱۳م'],
    ['t1405-p017', 172000000, 185000000, 'MacBook Air M2 — رای‌تاپ از ۱۷۴٬۹م، دیوار ۱۸۹م'],
    ['t1405-p027', 250000000, 275000000, 'PS5 Slim درایو‌دار — پی‌اس‌پرو ۲۷۵م، آسان‌سرویس ۲۸۰م'],
    ['t1405-p028', 235000000, 250000000, 'PS5 Slim دیجیتال — پی‌اس‌پرو ۲۵۰م، ترب باندل ۲۲۷م'],
    ['t1405-p029', 155000000, 172000000, 'Xbox Series S 512 — دیجی‌کالا ۱۶۹م، زوبین ۱۶۸–۱۷۳م'],
  ];
  let repriced = 0;
  for (const [rKey, rBase, rRef, rNote] of REPRICE_14050926) {
    const p = await db.product.findUnique({ where: { key: rKey }, select: { id: true } });
    if (!p) { console.log('reprice: skip (نیست)', rKey); continue; }
    await db.product.update({
      where: { id: p.id },
      data: {
        basePrice: rBase,
        refPrice: rRef,
        price: rBase, // تا نخستین استعلام فروشگاه‌ها — هم‌روال با seed
        baseSource: REPRICE_SOURCE + ' — ' + rNote,
        refSource: REPRICE_SOURCE,
        priceDate: REPRICE_DATE,
        priceRule: 'MANUAL',
        priceStatus: 'ACTIVE',
        priceUpdatedAt: new Date(),
      },
    });
    // عرضه‌های انبار همان کالا هم بروز شود (خرید ارزان‌ترین انبار = basePrice)
    const rOffers = await db.productOffer.findMany({ where: { productId: p.id, side: 'WAREHOUSE', active: true }, select: { id: true } });
    for (const o of rOffers) {
      await db.productOffer.update({
        where: { id: o.id },
        data: { offeredPrice: rBase, negotiatedPrice: rBase, fetchedShamsi: REPRICE_DATE, fetchedAt: new Date() },
      });
    }
    repriced++;
    console.log('reprice: OK', rKey, rBase, `offers:${rOffers.length}`);
  }
  console.log(`reprice(1405/09/26) → ${repriced} از ۷ کالا بروز شد`);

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
