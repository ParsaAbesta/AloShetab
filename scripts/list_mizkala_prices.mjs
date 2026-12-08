// استخراج «لیست قیمت + موجودی میز کالا» از پایگاه‌دادهٔ واقعی (Neon)
import { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';

const p = new PrismaClient();

const products = await p.product.findMany({
  orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
  include: { warehouse: { select: { nameFa: true } } },
});

const rows = products.map((x) => ({
  key: x.key,
  nameFa: x.nameFa,
  section: x.section,
  category: x.category,
  brand: x.brand || '',
  model: x.model || '',
  price: x.price,
  basePrice: x.basePrice,
  stock: x.stock,
  warranty: x.warranty || '',
  active: x.active,
  priceDate: x.priceDate || '',
  priceStatus: x.priceStatus,
  priceRule: x.priceRule,
  baseSource: x.baseSource || '',
  warehouse: x.warehouse?.nameFa || '',
  priceUpdatedAt: x.priceUpdatedAt ? x.priceUpdatedAt.toISOString() : '',
}));

writeFileSync('/tmp/mizkala_prices.json', JSON.stringify(rows, null, 1), 'utf8');
console.log('TOTAL products:', rows.length);
console.log('ACTIVE:', rows.filter((r) => r.active).length, '| INACTIVE:', rows.filter((r) => !r.active).length);
for (const r of rows) {
  console.log(
    `${r.active ? '✔' : '✖'} [${r.section}] ${r.nameFa} | ق:${r.price.toLocaleString('fa-IR')} | موجودی:${r.stock} | ${r.priceDate || '-'} | ${r.priceStatus} | ${r.warehouse || '-'}`
  );
}
await p.$disconnect();
