import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { logActivity } from '@/lib/reports';
import {
  SERVICES_1405,
  PRODUCTS_1405,
  WAREHOUSES_1405,
  SUPPLIER_BY_CATEGORY,
  SUPPLIER_BY_PRODUCT,
  CATALOG_TARIFF_DATE,
  CATALOG_BASE_SOURCE,
} from '@/lib/catalog1405';

export const dynamic = 'force-dynamic';

const BASIS_FA = '— تعرفهٔ سقف بازار تهران، ۱۴۰۵/۹/۲۴ (مبنای سنجاق/آچاره)';

/** پیش‌نمایش: چند ردیف از هر بخش وارد می‌شود و چند ردیف از قبل موجود است */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const serviceKeys = SERVICES_1405.map((s) => s.key);
  const productKeys = PRODUCTS_1405.map((p) => p.key);
  const warehouseKeys = WAREHOUSES_1405.map((w) => w.key);
  const [existingServices, existingProducts, existingWarehouses] = await Promise.all([
    db.service.count({ where: { key: { in: serviceKeys } } }),
    db.product.count({ where: { key: { in: productKeys } } }),
    db.warehouse.count({ where: { key: { in: warehouseKeys } } }),
  ]);
  return NextResponse.json({
    tariffDate: CATALOG_TARIFF_DATE,
    willImport: {
      services: SERVICES_1405.length - existingServices,
      products: PRODUCTS_1405.length - existingProducts,
      warehouses: WAREHOUSES_1405.length - existingWarehouses,
      offers: PRODUCTS_1405.length, // حداکثر: هر کالا یک عرضهٔ پایه از انبار ارزان‌ترین
    },
    alreadyExists: {
      services: existingServices,
      products: existingProducts,
      warehouses: existingWarehouses,
    },
  });
}

/** واردات یک‌کلیکی تعرفهٔ ۱۴۰۵/۹/۲۴ — انبارها، خدمات، کالاها و عرضهٔ پایهٔ انباری */
export async function POST() {
  if (!(await isAdmin())) return unauthorized();

  const result = {
    tariffDate: CATALOG_TARIFF_DATE,
    services: { created: 0, skipped: 0 },
    products: { created: 0, skipped: 0 },
    warehouses: { created: 0, skipped: 0 },
    offers: { created: 0, skipped: 0 },
  };

  // ۱) انبارها/تأمین‌کنندگان (از راه key — مقادیر ادمین دست‌نخورده می‌ماند)
  for (const w of WAREHOUSES_1405) {
    const existing = await db.warehouse.findUnique({ where: { key: w.key } });
    if (existing) { result.warehouses.skipped += 1; continue; }
    await db.warehouse.create({
      data: {
        key: w.key,
        nameFa: w.nameFa,
        kind: w.kind,
        website: w.website || null,
        phone: w.phone || null,
        address: w.address,
        city: w.city,
        verified: w.verified,
        verifiedAt: w.verified ? new Date() : null,
        priceListFresh: true,
        notes: `${w.notes} — تعرفهٔ ${CATALOG_TARIFF_DATE}`,
      },
    });
    result.warehouses.created += 1;
  }

  // ۲) خدمات (میز خدمات) — فقط موارد جدید ثبت می‌شود تا نرخ‌های ویرایش‌شدهٔ ادمین از بین نرود
  let sort = 100;
  for (const s of SERVICES_1405) {
    const existing = await db.service.findUnique({ where: { key: s.key } });
    if (existing) { result.services.skipped += 1; continue; }
    await db.service.create({
      data: {
        key: s.key,
        nameFa: s.nameFa,
        nameEn: s.nameEn,
        descFa: `${s.descFa} ${BASIS_FA}`,
        descEn: s.descEn,
        icon: s.icon,
        baseRate: s.baseRate,
        remoteCapable: s.remoteCapable,
        isMisc: false,
        category: s.category,
        subcategory: s.subcategory,
        active: true,
        sortOrder: sort++,
        edition: 'IRAN',
        currency: 'IRT',
      },
    });
    result.services.created += 1;
  }

  // ۳) کالاها (میز کالا — کالای دیجیتال)
  for (const p of PRODUCTS_1405) {
    const existing = await db.product.findUnique({ where: { key: p.key } });
    if (existing) { result.products.skipped += 1; continue; }
    await db.product.create({
      data: {
        key: p.key,
        nameFa: p.nameFa,
        nameEn: p.nameEn,
        descFa: `${p.descFa} — ${CATALOG_BASE_SOURCE}`,
        descEn: p.descEn,
        icon: p.icon,
        price: p.basePrice, // فیلد اجباری مدل Product — هم‌روال با «افزودن کالا» در پنل (price = basePrice تا نخستین استعلام)
        warranty: p.warranty,
        active: true,
        sortOrder: 100,
        section: 'GOODS',
        category: p.category,
        brand: p.brand,
        model: p.model,
        basePrice: p.basePrice,
        baseSource: CATALOG_BASE_SOURCE,
        priceDate: CATALOG_TARIFF_DATE,
        refPrice: p.refPrice,
        refSource: BASIS_FA.replace('— ', ''),
        priceRule: 'MANUAL',
        priceStatus: 'ACTIVE',
        priceUpdatedAt: new Date(),
        stock: 5,
      },
    });
    result.products.created += 1;
  }

  // ۴) عرضهٔ پایهٔ انباری هر کالا — «ارزان‌ترین انبار» با اولویت + یادداشت استعلام
  const productExempt = new Map<string, { warehouses: string[]; note: string }>();
  for (const m of SUPPLIER_BY_PRODUCT) {
    for (const k of m.productKeys) productExempt.set(k, { warehouses: m.warehouses, note: m.note });
  }
  for (const p of PRODUCTS_1405) {
    const product = await db.product.findUnique({ where: { key: p.key }, select: { id: true } });
    if (!product) continue;
    const supplier = productExempt.get(p.key);
    const whKeys = supplier?.warehouses ?? SUPPLIER_BY_CATEGORY[p.category] ?? ['wh-torob'];
    const note = supplier?.note ?? `مبنای دستهٔ ${p.category} — ارزان‌ترین اول؛ استعلام نهایی در ترب/انبار`;
    for (let i = 0; i < whKeys.length; i++) {
      const whKey = whKeys[i];
      const wh = await db.warehouse.findUnique({ where: { key: whKey } });
      if (!wh) continue;
      const dup = await db.productOffer.findFirst({
        where: { productId: product.id, storeName: wh.nameFa, fetchedShamsi: CATALOG_TARIFF_DATE },
        select: { id: true },
      });
      if (dup) { result.offers.skipped += 1; continue; }
      await db.productOffer.create({
        data: {
          side: 'WAREHOUSE',
          productId: product.id,
          storeId: null,
          storeName: wh.nameFa,
          offeredPrice: p.basePrice,
          negotiatedPrice: p.basePrice,
          currency: 'IRT',
          fetchedAt: new Date(),
          fetchedShamsi: CATALOG_TARIFF_DATE,
          source: 'MANUAL',
          active: true,
          note: `اولویت ${i + 1} — ${wh.nameFa}${wh.address ? ` | ${wh.address}` : ''}${wh.phone ? ` | تلفن: ${wh.phone}` : ''}${wh.website ? ` | ${wh.website}` : ''} | ${note}`,
        },
      });
      result.offers.created += 1;
    }
  }

  await logActivity('مالک (owner)', 'CATALOG_IMPORT_1405_09_24', `خدمات: ${result.services.created}/${SERVICES_1405.length} | کالا: ${result.products.created}/${PRODUCTS_1405.length} | انبار: ${result.warehouses.created}/${WAREHOUSES_1405.length} | عرضه: ${result.offers.created}`);

  return NextResponse.json({ ok: true, ...result });
}
