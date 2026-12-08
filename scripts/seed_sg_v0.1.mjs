// ─── سفارش‌گیر (SG) v0.1 — بذر کاتالوگ خدمات و ریزخدمات ─────────────────────
//  • ۲۵ خدمت + ۱۲۴ ریزخدمت از scripts/sg_data_v0.1.json (گروه‌ها: فنی، خانه، کسب‌وکار،
//    پروژه، خودرو، جهانی، میز کالا) — پیکربندی کامل در PROMPT-SOFARESHGIR-v0.1.md
//  • idempotent و غیرمخرب: upsert بر اساس کلید یکتا؛ هیچ deleteMany ندارد —
//    اجرای تکراری امن است و تنظیمات ادمین (قیمت‌های ویرایش‌شده) دست‌نخورده نمی‌ماند؟
//    خیر — price از دادهٔ نسخه بازنویسی می‌شود؛ ادمین پس از بذر می‌تواند ویرایش کند.
//  • اجرا:  node scripts/seed_sg_v0.1.mjs
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const db = new PrismaClient();
const ROOT = process.env.PROJECT_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'sg_data_v0.1.json'), 'utf-8'));

const KIND_OK = new Set(['SERVICE', 'GOODS', 'PROJECT', 'COORDINATION', 'INSTALL', 'REPAIR', 'SALE']);
const GROUP_OK = new Set(DATA.groups.map((g) => g.key));

async function main() {
  const meta = DATA.meta ?? {};
  console.log(`── سفارش‌گیر ${meta.version}: بذر کاتالوگ خدمات/ریزخدمات (${meta.date})`);
  if (DATA.meta?.idempotent !== true) throw new Error('دادهٔ بذر idempotent نیست — اجرا متوقف شد');

  // ۱) گروه‌ها فقط برای لاگ/کنترل — گروه در SgService با groupKey ذخیره می‌شود
  for (const g of DATA.groups) {
    if (!GROUP_OK.has(g.key)) throw new Error(`گروه نامعتبر: ${g.key}`);
  }

  // ۲) خدمات — upsert بر اساس کلید یکتا؛ هیچ حذفی انجام نمی‌شود
  let svcNew = 0, svcUpd = 0;
  let sortOrder = 0;
  for (const s of DATA.services) {
    const row = {
      nameFa: s.nameFa,
      nameEn: s.nameEn ?? '',
      groupKey: s.groupKey ?? 'tech',
      icon: s.icon ?? 'brand',
      descFa: s.descFa ?? '',
      scope: s.scope ?? 'BOTH',
      unit: s.unit ?? 'خدمت',
      active: true,
      sortOrder: sortOrder++,
    };
    const exist = await db.sgService.findUnique({ where: { key: s.key } });
    if (!exist) {
      await db.sgService.create({ data: { key: s.key, ...row } });
      svcNew++;
    } else {
      await db.sgService.update({ where: { key: s.key }, data: row });
      svcUpd++;
    }

    // ۳) ریزخدمات — upsert بر اساس کلید یکتا؛ ترتیب پایدار
    let so = 0;
    for (const sub of s.subs ?? []) {
      if (!KIND_OK.has(sub.kind)) throw new Error(`kind نامعتبر در ${sub.key}: ${sub.kind}`);
      if (sub.price !== null && sub.price !== undefined && !Number.isInteger(sub.price)) {
        throw new Error(`قیمت نامعتبر در ${sub.key}: ${sub.price}`);
      }
      const srow = {
        nameFa: sub.nameFa,
        kind: sub.kind,
        unit: sub.unit ?? 'عدد',
        price: sub.price ?? null,
        priceNote: sub.priceNote ?? '',
        needsModel: sub.needsModel ?? false,
        askModel: sub.askModel ?? '',
        active: true,
        sortOrder: so++,
      };
      const subExist = await db.sgSubService.findUnique({ where: { key: sub.key } });
      if (!subExist) {
        const parent = await db.sgService.findUnique({ where: { key: s.key }, select: { id: true } });
        if (!parent) throw new Error(`خدمت والد ${s.key} یافت نشد`);
        await db.sgSubService.create({ data: { key: sub.key, ...srow, serviceId: parent.id } });
      } else {
        await db.sgSubService.update({
          where: { key: sub.key },
          data: {
            serviceId: subExist.serviceId,
            nameFa: srow.nameFa,
            kind: srow.kind,
            unit: srow.unit,
            price: srow.price,
            priceNote: srow.priceNote,
            needsModel: srow.needsModel,
            askModel: srow.askModel,
            active: true,
            sortOrder: srow.sortOrder,
          },
        });
      }
    }
  }

  const svcs = await db.sgService.count();
  const subs = await db.sgSubService.count();
  console.log(`sgService → ${svcNew} ساخته شد، ${svcUpd} بروز شد (کل فعال: ${svcs})`);
  console.log(`sgSubService → کل: ${subs}`);
  console.log('── بذر سفارش‌گیر v0.1 با موفقیت انجام شد (بدون حذف رکورد)');
}

main()
  .catch((e) => { console.error('خطای بذر:', e); process.exit(1); })
  .finally(() => db.$disconnect());
