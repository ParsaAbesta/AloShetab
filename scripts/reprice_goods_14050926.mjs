// reprice_goods_14050926.mjs — بروزرسانی قیمت ۷ کالای کهنه در دیتابیس زنده (۱۴۰۵/۰۹/۲۶)
// اجرا:  DATABASE_URL='<رشتهٔ Neon>' node scripts/reprice_goods_14050926.mjs
//  یا:   DATABASE_URL='<رشتهٔ Neon>' bun scripts/reprice_goods_14050926.mjs
// کارکرد: قیمت خرید/پایه، سقف مرجع، price=basePrice و عرضه‌های انبار را برای ۷ کالای
// دارای استعلام تازهٔ وب بروز می‌کند؛ priceDate → 1405/09/26. Idempotent.
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const DATE = '1405/09/26';
const SOURCE = 'استعلام وب ۱۴۰۵/۰۹/۲۶ — دیجی‌کالا/ترب/زوبین/پی‌اس‌پرو';

// [key, basePrice, refPrice, note]
const FIXES = [
  ['t1405-p007', 168000000, 179000000, 'A56 12/256 — دیجی‌کالا ۱۷۸٬۸م، دیوار ۱۷۵م'],
  ['t1405-p010', 225000000, 240000000, 'iPhone 16 128 — ترب ارزان‌ترین فروشگاه ۲۳۹٬۱م'],
  ['t1405-p027', 250000000, 275000000, 'PS5 Slim درایو‌دار — پی‌اس‌پرو ۲۷۵م، آسان‌سرویس ۲۸۰م'],
  ['t1405-p028', 235000000, 250000000, 'PS5 Slim دیجیتال — پی‌اس‌پرو ۲۵۰م، ترب باندل ۲۲۷م'],
  ['t1405-p029', 155000000, 172000000, 'Xbox Series S 512 — دیجی‌کالا ۱۶۹م، زوبین ۱۶۸–۱۷۳م'],
  ['t1405-p014', 290000000, 315000000, 'TUF A15 RTX4050 — ترب ارزان‌ترین ۳۱۳م'],
  ['t1405-p017', 172000000, 185000000, 'MacBook Air M2 — رای‌تاپ از ۱۷۴٬۹م، دیوار ۱۸۹م'],
];

for (const [key, basePrice, refPrice, note] of FIXES) {
  const p = await db.product.findUnique({ where: { key }, select: { id, basePrice, refPrice, price } });
  if (!p) { console.log('SKIP (نیست):', key); continue; }
  await db.product.update({
    where: { id: p.id },
    data: {
      basePrice,
      refPrice,
      price: basePrice, // تا نخستین استعلام فروشگاه‌ها — هم‌روال با seed
      baseSource: SOURCE + ' — ' + note,
      refSource: SOURCE,
      priceDate: DATE,
      priceRule: 'MANUAL',
      priceStatus: 'ACTIVE',
      priceUpdatedAt: new Date(),
    },
  });
  // عرضه‌های انبار همان کالا هم بروز شود (خرید ارزان‌ترین انبار = basePrice)
  const offers = await db.productOffer.findMany({ where: { productId: p.id, side: 'WAREHOUSE', active: true }, select: { id } });
  for (const o of offers) {
    await db.productOffer.update({
      where: { id: o.id },
      data: { offeredPrice: basePrice, negotiatedPrice: basePrice, fetchedShamsi: DATE, fetchedAt: new Date() },
    });
  }
  console.log('OK', key, basePrice, refPrice, `offers:${offers.length}`);
}
console.log('DONE — ۷ کالا بروز شد (۱۴۰۵/۰۹/۲۶)');
await db.$disconnect();
