import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
const keys = ['VERSION', 'REFERRAL_PERCENT'];
for (const k of keys) {
  const s = await p.setting.findUnique({ where: { key: k } });
  console.log(k, '=', s ? s.value : '(missing)');
}
const counts = {
  Service: await p.service.count(),
  ServiceDetail: await p.serviceDetail.count(),
  Part: await p.part.count(),
  Warehouse: await p.warehouse.count(),
  Store: await p.store.count(),
  ProductOffer: await p.productOffer.count(),
  Product: await p.product.count(),
  Setting: await p.setting.count(),
  AdminUser: await p.adminUser.count(),
};
console.log('ROW COUNTS:', JSON.stringify(counts, null, 1));
await p.$disconnect();
