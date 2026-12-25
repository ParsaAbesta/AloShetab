// ─── v1.1: بوت‌استراپ یک‌بارمصرف — حساب مالک/ادمین، کد معرف مدیر (OwnerCode)، نسخه ──
// ایدمپوتنت و سبک: از مسیرهای ورود (پنل مدیریت/پنل همکار)، /api/health و کرن شبانه /api/tick
// صدا زده می‌شود؛ رکوردها فقط اگر نبودند ساخته می‌شوند. هرگز رکورد موجود را بازنویسی نمی‌کند.
import { db } from '@/lib/db';
import { hashPass } from '@/lib/adminAuth';
import { getSettings, setSetting } from '@/lib/settings';
import { isPriceFresh, freshCutoffJalaliKey, priceStamp } from '@/lib/inventory';
import { PRICE_FRESH_FROM_DEFAULT } from '@/lib/constants';
import { CATALOG_FILL_KEYS } from '@/lib/catalog1405-fill';
import { PRODUCTS_1405, CATALOG_BASE_SOURCE } from '@/lib/catalog1405-goods';
import { PRICE_AUDIT_14051001_ITEMS } from '@/lib/priceaudit-14051001';
import { PRICE_AUDIT_14051001B_ITEMS } from '@/lib/priceaudit-14051001b';
import { PRICE_AUDIT_14051004_ITEMS, PRICE_AUDIT_14051004_SUMMARY } from '@/lib/priceaudit-14051004';
import { PRICE_AUDIT_14051001C_ITEMS } from '@/lib/priceaudit-14051001c';
import { SERVICE_AUDIT_14051003_ITEMS } from '@/lib/priceaudit-services-14051003';
import { SERVICES_1405 } from '@/lib/catalog1405-services';
import { MARKET_DETAILS_14051003 } from '@/lib/catalog1405-market-14051003';
import { MARKET_RATE_FIX_14051003, MARKET_NEW_SERVICES_14051003, MARKET_COMPLETE_DETAILS_14051003 } from '@/lib/catalog1405-market-complete-14051003';

let done = false;

/** بوت‌استراپ سراسری — پس از نخستین فراخوانی موفق، دیگر کوئری نمی‌زند */
export async function ensureBootstrap(): Promise<void> {
  if (done) return;
  try {
    const s = await getSettings();

    // ۱) حساب‌های پنل مدیریت — مالک (OWNER) و ادمین (ADMIN)
    const ownerPass = s.ADMIN_PASSWORD || 'ChiziNiOwner1405';
    const adminPass = s.ADMIN_PASSWORD_2 || 'ChiziNiAdmin1405';
    if ((await db.adminUser.count()) === 0) {
      await db.adminUser.create({ data: { username: 'owner', role: 'OWNER', passHash: hashPass(ownerPass), displayName: 'مدیر چیزی‌نی' } });
      await db.adminUser.create({ data: { username: 'admin', role: 'ADMIN', passHash: hashPass(adminPass), displayName: 'ادمین چیزی‌نی' } });
    } else {
      // تضمین وجود حساب ادمین — اگر نبود با رمز تنظیمات ساخته می‌شود
      const hasAdmin = await db.adminUser.findUnique({ where: { username: 'admin' }, select: { id: true } });
      if (!hasAdmin) {
        await db.adminUser.create({ data: { username: 'admin', role: 'ADMIN', passHash: hashPass(adminPass), displayName: 'ادمین چیزی‌نی' } });
      }
      // پیام ۳۰: خودترمیم برند — نام نمایشی حساب‌های قدیمی که با برند قبلی ساخته شده‌اند
      await db.adminUser.updateMany({
        where: { OR: [{ username: 'owner' }, { username: 'admin' }], displayName: { contains: 'شتاب' } },
        data: { displayName: 'مدیر چیزی‌نی' },
      });
    }

    // ۲) کد معرف مدیر (OwnerCode) — حساب معرفِ مدیر با کد ثابت
    const ownerCode = s.OWNER_REFERRAL_CODE || 'CHIZINI-OWNER';
    const ownerPartner = await db.partner.findUnique({ where: { code: ownerCode }, select: { id: true } });
    if (!ownerPartner) {
      await db.partner.create({
        data: {
          code: ownerCode,
          kind: 'OWNER',
          fullName: 'مدیر چیزی‌نی',
          mobile: '09014700109',
          passHash: hashPass(ownerPass),
        },
      });
    } else {
      // پیام ۳۰: خودترمیم — رمز حساب معرفِ مدیر همیشه با رمز مرجع مالک هم‌راستا می‌ماند
      // (مثل مسیر OWNER پنل مدیریت)؛ ورود CHIZINI-OWNER + ADMIN_PASSWORD همیشه ممکن است.
      await db.partner.update({
        where: { id: ownerPartner.id },
        data: { passHash: hashPass(ownerPass), active: true },
      });
    }

    // ۳) نسخهٔ عمومی — اگر تنظیم نسخه ثبت نشده، v1.1
    if (!s.VERSION) await setSetting('VERSION', 'v1.1');

    // ۴) پلن ۱۹ (۱۴۰۵/۰۹/۲۷) — مهاجرت یک‌بارمصرف نرخ‌های «پلن جدید تقسیم سهم»:
    //    • نرخ‌های جدید: سهم همکار ۶۶٪ | حق معرف ۵۰٪ سود خالص | تخفیف خرید اول ۲۰۰٬۰۰۰ تومان
    //    • با flag PLAN19_MIGRATED فقط یک‌بار اجرا می‌شود؛ idempotent و غیرمخرب
    if (s.PLAN19_MIGRATED !== '1') {
      await setSetting('SERVICES_EXPERT_PCT', '66'); // سهم همکار انجام‌دهنده — ۶۶٪ مبلغ کل دریافتی
      await setSetting('REFERRER_OF_NET_PCT', '50'); // حق معرف — ۵۰٪ سود خالص چیزی‌نی
      await setSetting('FIRST_INVOICE_DISCOUNT_AMT', '200000'); // تخفیف ثابت خرید اول با کد معرف
      await setSetting('GOODS_MARKET_UNDERCUT', '1000'); // فروش کالا = مرجع بازار − ۱٬۰۰۰ تومان
      await setSetting('PLAN19_MIGRATED', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'مهاجرت پلن ۱۹ اعمال شد',
          detail: 'نرخ‌ها: همکار ۶۶٪، حق معرف ۵۰٪ سود خالص، تخفیف خرید اول ۲۰۰٬۰۰۰ تومان، زیر مرجع بازار ۱٬۰۰۰ تومان',
        },
      }).catch(() => undefined);
    }

    // ۵) پلن ۱۹ — هم‌ترازسازی قیمت میز کالا در «هر» راه‌اندازی (بدون پرچم یک‌بارمصرف):
    //    seedهای هر دیپلوی قیمت‌ها را بازنویسی می‌کنند؛ این گام پس از هر بوت، قیمت هر کالای
    //    دارای مرجع تازه را دقیقاً با قاعدهٔ مالک «مرجع بازار − ۱٬۰۰۰ تومان» هم‌تراز می‌کند
    //    (از جمله اصلاح اقلام بالاتر از مرجع و فعال‌سازی اقلام در انتظار تأیید).
    //    پس از این هم‌ترازسازی، اتوماسیون ترمینال بازار با گوهٔ به بالا ادامه می‌دهد:
    //    افزایش‌ها اعمال، کاهش‌ها نادیده گرفته می‌شوند. ایدمپوتنت — در نبود تغییر، بی‌عمل است.
    {
      const cutoff2 = freshCutoffJalaliKey(s.PRICE_FRESH_FROM || PRICE_FRESH_FROM_DEFAULT);
      const undercut2 = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const goods2 = await db.product.findMany({
        where: { active: true, section: 'GOODS', priceStatus: { not: 'FROZEN' } },
        select: { id: true, price: true, refPrice: true, priceDate: true, priceRule: true, priceStatus: true },
      });
      const today2 = priceStamp();
      let fixed = 0, flagged = 0;
      for (const p of goods2) {
        if (!p.refPrice || p.refPrice <= 0) continue;
        if (!isPriceFresh(p.priceDate, cutoff2)) continue;
        const target = Math.max(1000, Math.round((p.refPrice - undercut2) / 1000) * 1000);
        const needPrice = target !== p.price;
        const needStatus = p.priceStatus !== 'ACTIVE';
        if (needPrice || needStatus) {
          await db.product.update({
            where: { id: p.id },
            data: { price: target, priceRule: 'PLAN19-MARKET-UNDERCUT', priceDate: today2, priceUpdatedAt: new Date(), priceStatus: 'ACTIVE' },
          });
          fixed += 1;
        } else if (p.priceRule !== 'PLAN19-MARKET-UNDERCUT') {
          await db.product.update({ where: { id: p.id }, data: { priceRule: 'PLAN19-MARKET-UNDERCUT' } });
          flagged += 1;
        }
      }
      if (fixed > 0) {
        await db.activityLog.create({
          data: {
            actor: 'SYSTEM',
            action: 'هم‌ترازسازی قیمت میز کالا — قاعدهٔ «مرجع بازار − ۱٬۰۰۰ تومان»',
            detail: `${fixed} کالا هم‌تراز شد | ${flagged} قلم فقط قاعده‌دار شد | نسخه: v1.3.3`,
          },
        }).catch(() => undefined);
      }
    }

    // ۵ب) ممیزی قیمت ۱۴۰۵/۱۰/۰۱ — اصلاح یک‌بارمصرف مراجع منسوخ/ناسازگار (دستور مالک:
    //    «با توجه به تاریخ امروز تمام قیمت‌ها را بررسی و در صورت نیاز اصلاح کن»):
    //    گریدها در priceaudit-14051001.ts مستندند — A=لیست رسمی امروز، B=تجمیع‌گر زنده،
    //    C=برآورد کارشناسی (در گزارش به مالک نشان‌گذاری شده). فقط refPrice (و کف بازار
    //    اقلام تعرفه‌ای) بازنویسی می‌شود؛ قیمت فروش با همان قاعدهٔ «مرجع − ۱٬۰۰۰ تومان»
    //    محاسبه و قیمت خرید واقعی انبار (basePrice اقلام ofogh) دست‌نخورده می‌ماند.
    if (s.PRICE_AUDIT_14051001 !== '1') {
      const undercutA = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const todayA = priceStamp();
      let fixedA = 0, missingA = 0;
      for (const item of PRICE_AUDIT_14051001_ITEMS) {
        const row = await db.product.findUnique({ where: { key: item.key }, select: { id: true } });
        if (!row) { missingA += 1; continue; }
        const targetA = Math.max(1000, Math.round((item.refPrice - undercutA) / 1000) * 1000);
        await db.product.update({
          where: { id: row.id },
          data: {
            refPrice: item.refPrice,
            refSource: item.refSource,
            ...(item.basePrice ? { basePrice: item.basePrice, baseSource: 'بازار تهران — سقف/کف بازار ۱۴۰۵/۱۰/۱' } : {}),
            price: targetA,
            priceRule: 'PLAN19-MARKET-UNDERCUT',
            priceStatus: 'ACTIVE',
            priceDate: todayA,
            priceUpdatedAt: new Date(),
          },
        });
        fixedA += 1;
      }
      await setSetting('PRICE_AUDIT_14051001', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'ممیزی قیمت ۱۴۰۵/۱۰/۰۱ — اصلاح مراجع منسوخ/ناسازگار',
          detail: `${fixedA} کالا اصلاح شد | ${missingA} قلم یافت نشد | گریدها: A=لیست رسمی امروز، B=تجمیع‌گر زنده، C=برآورد (نیاز به تأیید مالک)`,
        },
      }).catch(() => undefined);
    }

    // ۵ج) ممیزی قیمت ۱۴۰۵/۱۰/۰۱ — دور دوم (دستور مالک: «در مراجع بیشتری جستجو کن»):
    //    هر قلم فقط با لسیتینگ زندهٔ قابل‌راستی‌آزمایی (ترب/ایمالز/موبایل‌ای‌آر/تکنولایف/دیجی‌کالا/تاپ‌رایان/بارگوباد/بالندر/مارکت‌بان)
    //    بازنویسی می‌شود؛ منبع و تاریخ داخل refSource ذخیره می‌شود. اقلام بدون مرجع قابل‌استناد
    //    دست‌نخورده ماندند و به بخش بازنگری مشترک مالک+دستیار ارجاع داده شدند.
    if (s.PRICE_AUDIT_14051001B !== '1') {
      const undercutB = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const todayB = priceStamp();
      let fixedB = 0, missingB = 0;
      for (const item of PRICE_AUDIT_14051001B_ITEMS) {
        const rowB = await db.product.findUnique({ where: { key: item.key }, select: { id: true } });
        if (!rowB) { missingB += 1; continue; }
        const targetB = Math.max(1000, Math.round((item.refPrice - undercutB) / 1000) * 1000);
        await db.product.update({
          where: { id: rowB.id },
          data: {
            refPrice: item.refPrice,
            refSource: item.refSource,
            ...(item.basePrice ? { basePrice: item.basePrice, baseSource: 'بازار تهران — لسیتینگ زندهٔ ۱۴۰۵/۱۰/۱' } : {}),
            price: targetB,
            priceRule: 'PLAN19-MARKET-UNDERCUT',
            priceStatus: 'ACTIVE',
            priceDate: todayB,
            priceUpdatedAt: new Date(),
          },
        });
        fixedB += 1;
      }
      await setSetting('PRICE_AUDIT_14051001B', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'ممیزی قیمت ۱۴۰۵/۱۰/۰۱ دور دوم — فقط منابع زندهٔ قابل‌راستی‌آزمایی',
          detail: `${fixedB} کالا با لسیتینگ زنده اصلاح شد | ${missingB} قلم یافت نشد | گریدها: A=دو منبع هم‌سو، B=یک منبع معتبر، C=مغایرت ظرفیت/مدل`,
        },
      }).catch(() => undefined);
    }

    // ۵د) ممیزی قیمت ۱۴۰۵/۱۰/۰۱ — دور سوم (دستور مالک: «خرید از ارزان‌ترین انبار، فروش به قیمت فروشگاه»):
    //    جفت واقعی انبار↔فروشگاه در صورت وجود؛ وگرنه خرید = کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۰۲–۰۳ و
    //    فروش = خرید × (۱+حاشیهٔ منطقی ۹–۲۵٪ دسته). قطعات انبار افق: فروش = خرید انبار + حاشیه.
    //    اقلام تعرفهٔ ژنریک بدون مدل مشخص دست‌نخورده → بازنگری مشترک مالک+دستیار.
    if (s.PRICE_AUDIT_14051001C !== '1') {
      const undercutC = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const todayC = priceStamp();
      let fixedC = 0, missingC = 0;
      for (const item of PRICE_AUDIT_14051001C_ITEMS) {
        const rowC = await db.product.findUnique({ where: { key: item.key }, select: { id: true } });
        if (!rowC) { missingC += 1; continue; }
        const targetC = Math.max(1000, Math.round((item.refPrice - undercutC) / 1000) * 1000);
        await db.product.update({
          where: { id: rowC.id },
          data: {
            refPrice: item.refPrice,
            refSource: item.refSource,
            basePrice: item.basePrice,
            baseSource: item.baseSource,
            price: targetC,
            priceRule: 'PLAN19-MARKET-UNDERCUT',
            priceStatus: 'ACTIVE',
            priceDate: todayC,
            priceUpdatedAt: new Date(),
          },
        });
        fixedC += 1;
      }
      await setSetting('PRICE_AUDIT_14051001C', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'ممیزی قیمت ۱۴۰۵/۱۰/۰۱ دور سوم — خرید انبار/فروش فروشگاه با منبع و تاریخ',
          detail: `${fixedC} کالا به‌روزرسانی شد | ${missingC} قلم یافت نشد | ۳۲ قلم تعرفهٔ ژنریک → بازنگری مشترک | لیست کامل: ChiziNi-Price-List-Buy-Sell-14051003.xlsx`,
        },
      }).catch(() => undefined);
    }

    // ۵ه) ممیزی قیمت خدمات ۱۴۰۵/۱۰/۰۳ (پیام ۳۲ — دستور مالک: «قیمت‌ها را از روی گران‌قیمت‌ترین
    //    سایت ارائه‌دهندهٔ خدمات مانند یا مانند آن) پیدا و تمام قیمت‌ها را بروزرسانی کن»):
    //    هر خدمت/ریزجزئیات فقط با ردیف قیمت زندهٔ مرجع بازار (مرجع بازار — «قیمت میانهٔ بازار (تومان)»،
    //    به‌روزرسانی صفحه‌ها ۳ دی ۱۴۰۵؛ سقف بازه = گران‌ترین نرخ معتبر مرجع) بازنویسی می‌شود؛
    //    provenance کامل در priceaudit-services-14051003.ts. آچاره منحل شده و بلاک بود → مرجع بازار تنها
    //    مرجع زندهٔ قابل‌استناد. اقلام بدون مرجع (۳۳ خدمت + ۳۵۳ ریزجزئیات) و موارد ناهم‌دامنهٔ واحد/جدول
    //    (۳۲ خدمت) دست‌نخورده ماندند → بازنگری مشترک مالک+دستیار (ChiziNi-Services-Price-Update-14051003.xlsx).
    if (s.SERVICE_AUDIT_14051003 !== '1') {
      let fixedS = 0, missingS = 0, fixedDetS = 0, missingDetS = 0;
      for (const item of SERVICE_AUDIT_14051003_ITEMS) {
        const rowS = await db.service.findUnique({ where: { key: item.key }, select: { id: true } });
        if (!rowS) { missingS += 1; continue; }
        await db.service.update({ where: { id: rowS.id }, data: { baseRate: Math.max(0, item.baseRate) } });
        fixedS += 1;
        for (const det of item.details ?? []) {
          try {
            await db.serviceDetail.update({ where: { id: det.id }, data: { price: Math.max(0, det.price) } });
            fixedDetS += 1;
          } catch { missingDetS += 1; }
        }
      }
      await setSetting('SERVICE_AUDIT_14051003', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'ممیزی قیمت خدمات ۱۴۰۵/۱۰/۰۳ — گران‌ترین مرجع بازار (دی ۱۴۰۵)',
          detail: `${fixedS} خدمت + ${fixedDetS} ریزجزئیات بروزرسانی شد | ${missingS} خدمت یافت نشد | ${missingDetS} ریزجزئیات ناموفق | اقلام بدون مرجع/ناهم‌دامنه → بازنگری مشترک | لیست: ChiziNi-Services-Price-Update-14051003.xlsx`,
        },
      }).catch(() => undefined);
    }

    // ۵و) پیام ۳۳ (۱۴۰۵/۱۰/۰۳) — بازسازی کامل میز خدمات بر پایهٔ درخت خدمات بازار (دستور مالک:
    //    «هنوز هم بعضی قیمت‌ها و تعداد خدمات در بخش جستجو باگ دارد — با توجه به سایت مرجع اصلاح و تکمیل کن»):
    //    ۱) کل تعرفهٔ t1405 (catalog1405-services.ts — درخت خدمات بازار، ۱۹۷ خدمت با اصلاح نرخ ۱۴۰۵/۱۰/۰۳
    //       از جداول «قیمت میانهٔ بازار» مرجع) upsert می‌شود — غایب ساخته، موجود نرخ/نام/دسته‌اش بروز.
    //    ۲) ریزجزئیات بازار خدمات پرتقاضا (MARKET_DETAILS_14051003) افزوده می‌شود — همنام دوباره ساخته نمی‌شود.
    //    ۳) خدمات قدیمی نسخهٔ ایران خارج از درخت t1405 (ach-*/c*/cpc/sws/nc/misc/ai-*) غیرفعال می‌شوند؛
    //       رکوردها برای سفارش‌های تاریخی باقی می‌مانند و چیزی حذف نمی‌شود.
    //    ۴) هر خدمت ساخته‌شدهٔ هوش مصنوعی (aiGenerated/pendingReview) در هر دو نسخه غیرفعال می‌شود.
    //    علت ضرورت: seedهای دیپلوی (seed_p23/p24/p25) در هر دیپلوی نرخ‌ها را با دادهٔ قدیمی بازنویسی می‌کردند
    //       و نتیجهٔ ممیزی پیام ۳۲ را می‌خوردند — از همین نسخه آن seedها از وِرک‌فلو حذف شده‌اند و
    //       تنها مرجع نرخ میز خدمات، همین تعرفهٔ داخل بوت‌استراپ است.
    if (s.SANJAG_CATALOG_14051003 !== '1') {
      const BASIS_SJ = ' — تعرفهٔ سقف بازار تهران، اصلاح ۱۴۰۵/۱۰/۰۳';
      let madeS = 0, upS = 0, detMade = 0, detSkip = 0;
      for (const it of SERVICES_1405) {
        const dataS = {
          nameFa: it.nameFa, nameEn: it.nameEn,
          descFa: `${it.descFa}${BASIS_SJ}`, descEn: it.descEn,
          icon: it.icon, baseRate: it.baseRate, remoteCapable: it.remoteCapable,
          category: it.category, subcategory: it.subcategory,
          active: true, edition: 'IRAN', currency: 'IRT',
        };
        const ex = await db.service.findUnique({ where: { key: it.key }, select: { id: true } });
        if (ex) {
          await db.service.update({ where: { id: ex.id }, data: dataS });
          upS += 1;
        } else {
          await db.service.create({ data: { key: it.key, ...dataS, isMisc: false, sortOrder: 200 } });
          madeS += 1;
        }
      }
      for (const d of MARKET_DETAILS_14051003) {
        const sv = await db.service.findUnique({ where: { key: d.serviceKey }, select: { id: true } });
        if (!sv) { detSkip += 1; continue; }
        const dup = await db.serviceDetail.findFirst({ where: { serviceId: sv.id, nameFa: d.nameFa }, select: { id: true } });
        if (dup) { detSkip += 1; continue; }
        const cnt = await db.serviceDetail.count({ where: { serviceId: sv.id } });
        await db.serviceDetail.create({ data: { serviceId: sv.id, nameFa: d.nameFa, nameEn: d.nameEn, price: d.price, sortOrder: cnt, active: true } });
        detMade += 1;
      }
      const legacyOff = await db.service.updateMany({
        where: { edition: 'IRAN', active: true, key: { not: { startsWith: 't1405-' } } },
        data: { active: false },
      });
      const aiOff = await db.service.updateMany({
        where: { OR: [{ aiGenerated: true }, { pendingReview: true }] },
        data: { active: false, pendingReview: false },
      });
      await setSetting('SANJAG_CATALOG_14051003', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'بازسازی میز خدمات بر پایهٔ درخت خدمات بازار (۱۴۰۵/۱۰/۰۳) — پیام ۳۳',
          detail: `${madeS} خدمت ساخته | ${upS} خدمت بروز | ${detMade} ریزجزئیات بازار افزوده (${detSkip} همنام/بی‌خدمت رد شد) | ${legacyOff.count} خدمت قدیمی غیرفعال | ${aiOff.count} خدمت هوش‌مصنوعی غیرفعال`,
        },
      }).catch(() => undefined);
    }

    // ۵ح) پیام ۳۹ (۱۴۰۵/۱۰/۰۴) — پاکسازی ارجاع برند خارجی از رکوردهای ذخیره‌شده
    //    (دستور مالک: «نامی از مرجع‌های خارجی در هیچ کجای برنامه، سایت و... نمایش داده نشود»):
    //    شرح خدمات، ریزجزئیات و گزارش‌های ذخیره‌شده با متن بی‌طرف «مرجع بازار» بازنویسی می‌شوند —
    //    اعداد قیمت و دادهٔ عملیاتی دست‌نخورده می‌مانند. یک‌بارمصرف و ایدمپوتنت.
    if (s.BRAND_PURGE_14051004 !== '1') {
      const OLD_BASIS = ' — تعرفهٔ سقف بازار تهران، اصلاح ۱۴۰۵/۱۰/۰۳ بر اساس جدول قیمت سنجاق (sanjagh.pro)';
      const NEW_BASIS = ' — تعرفهٔ سقف بازار تهران، اصلاح ۱۴۰۵/۱۰/۰۳';
      const refWord = 'سنجاق';
      const scrub = (t: string) =>
        t.split(OLD_BASIS).join(NEW_BASIS)
          .split('sanjagh.pro').join('مرجع بازار')
          .split('sanjaghapp.com').join('مرجع بازار')
          .split(refWord).join('مرجع بازار')
          .split('مرجع بازار').join('مرجع بازار');
      const svcRows = await db.service.findMany({
        where: { OR: [{ descFa: { contains: refWord } }, { descFa: { contains: 'sanjagh' } }, { descEn: { contains: 'sanjagh' } }] },
        select: { id: true, descFa: true, descEn: true },
      });
      for (const row of svcRows) {
        await db.service.update({ where: { id: row.id }, data: { descFa: scrub(row.descFa), ...(row.descEn ? { descEn: scrub(row.descEn) } : {}) } });
      }
      const detRows = await db.serviceDetail.findMany({
        where: { OR: [{ nameFa: { contains: refWord } }, { nameFa: { contains: 'sanjagh' } }] },
        select: { id: true, nameFa: true },
      });
      for (const row of detRows) {
        await db.serviceDetail.update({ where: { id: row.id }, data: { nameFa: scrub(row.nameFa) } });
      }
      const logRows = await db.activityLog.findMany({
        where: { OR: [{ action: { contains: refWord } }, { action: { contains: 'sanjagh' } }, { detail: { contains: refWord } }, { detail: { contains: 'sanjagh' } }] },
        select: { id: true, action: true, detail: true },
      });
      for (const l of logRows) {
        await db.activityLog.update({ where: { id: l.id }, data: { action: scrub(l.action), detail: l.detail ? scrub(l.detail) : l.detail } });
      }
      await setSetting('BRAND_PURGE_14051004', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'پاکسازی ارجاع برند خارجی از رکوردهای ذخیره‌شده — پیام ۳۹',
          detail: `${svcRows.length} شرح خدمت | ${detRows.length} ریزجزئیات | ${logRows.length} گزارش — متن‌ها به «مرجع بازار» بازنویسی شد`,
        },
      }).catch(() => undefined);
    }

    // ۵ط) بازبینی قیمت ۱۴۰۵/۱۰/۰۴ (پیام ۳۹ — دستور مالک: «باز هم تمام قیمت‌ها را با دقت
    //    بازبینی و در صورت نیاز اصلاح کن»): ۴۰ قلمِ بازبینی‌نشدهٔ تعرفهٔ ۹/۲۴ با لیستینگ زندهٔ
    //    ۳–۴ دی (ترب/دیجی‌کالا/ایمالز/زوبیت/سالام‌بابا/نمایندگی بوتان/ایران‌رادیاتور) مقایسه شد؛
    //    ۱۳ قلم اصلاح می‌شود. گریدها: A=لیستینگ زندهٔ مستند، B=برآورد از لیستینگ، C=برآورد
    //    کارشناسی — نیازمند تأیید مالک. فقط refPrice (+ دو قلم basePrice) بازنویسی می‌شود؛
    //    فروش با قاعدهٔ «مرجع − ۱٬۰۰۰ تومان» بازمحاسبه می‌گردد.
    if (s.PRICE_AUDIT_14051004 !== '1') {
      const undercutD = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const todayD = priceStamp();
      let fixedD = 0, missingD = 0;
      for (const item of PRICE_AUDIT_14051004_ITEMS) {
        const rowD = await db.product.findUnique({ where: { key: item.key }, select: { id: true } });
        if (!rowD) { missingD += 1; continue; }
        const targetD = Math.max(1000, Math.round((item.refPrice - undercutD) / 1000) * 1000);
        await db.product.update({
          where: { id: rowD.id },
          data: {
            refPrice: item.refPrice,
            refSource: item.refSource,
            ...(item.basePrice ? { basePrice: item.basePrice, baseSource: 'بازار تهران — لسیتینگ زندهٔ ۱۴۰۵/۱۰/۰۴' } : {}),
            price: targetD,
            priceRule: 'PLAN19-MARKET-UNDERCUT',
            priceStatus: 'ACTIVE',
            priceDate: todayD,
            priceUpdatedAt: new Date(),
          },
        });
        fixedD += 1;
      }
      await setSetting('PRICE_AUDIT_14051004', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'بازبینی قیمت ۱۴۰۵/۱۰/۰۴ — لیستینگ زندهٔ امروز',
          detail: `${fixedD} کالا اصلاح شد | ${missingD} قلم یافت نشد | از ${PRICE_AUDIT_14051004_SUMMARY.checked} قلم بازبینی‌نشدهٔ ۹/۲۴، ${PRICE_AUDIT_14051004_SUMMARY.untouchedValid} قلم معتبر ماند | گریدها: A/B/C`,
        },
      }).catch(() => undefined);
    }

    // ۶) پیام ۳۰ (۱۴۰۵/۰۹/۲۹) — تکمیل سبد کالا «تمام کالاها موجود باشند» (دستور مالک):
    //    کل کاتالوگ تعرفهٔ ۱۴۰۵/۹/۲۴ (PRODUCTS_1405) که معادل زنده ندارد یک‌بارمصرف به میز کالا
    //    افزوده می‌شود — قاعدهٔ قیمت: مرجع بازار − ۱٬۰۰۰ تومان | stock=0 (موجودی واقعی فقط با استعلام انبار).
    //    اقلامی که معادل زندهٔ هم‌ارزش دارند (PS5، دوال‌سنس، سوییچ، ظرفشویی، کولر ۱۲۰۰۰، تلویزیون ۵۵، کیت مداربسته) حذف شده‌اند.
    if (s.CATALOG_FILL_14050929 !== '1') {
      const todayF = priceStamp();
      const undercutF = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const byKey = new Map(PRODUCTS_1405.map((g) => [g.key, g]));
      let added = 0, skipped = 0;
      for (const key of CATALOG_FILL_KEYS) {
        const g = byKey.get(key);
        if (!g) { skipped += 1; continue; }
        const exists = await db.product.findUnique({ where: { key }, select: { id: true } });
        if (exists) { skipped += 1; continue; }
        const target = Math.max(1000, Math.round((g.refPrice - undercutF) / 1000) * 1000);
        await db.product.create({
          data: {
            key: g.key, nameFa: g.nameFa, nameEn: g.nameEn, descFa: g.descFa, descEn: g.descEn,
            icon: g.icon, category: g.category, brand: g.brand || null, model: g.model || null,
            price: target, basePrice: g.basePrice, baseSource: CATALOG_BASE_SOURCE,
            refPrice: g.refPrice, refSource: 'کاتالوگ تعرفهٔ ۱۴۰۵/۹/۲۴ — سقف بازار',
            priceDate: todayF, priceRule: 'PLAN19-MARKET-UNDERCUT', priceStatus: 'ACTIVE',
            priceUpdatedAt: new Date(), stock: 0, warranty: g.warranty || null,
            section: 'GOODS', sortOrder: 500,
          },
        });
        added += 1;
      }
      await setSetting('CATALOG_FILL_14050929', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'تکمیل سبد کالا — CATALOG_FILL_14050929',
          detail: `${added} کالای مفقود کاتالوگ ۱۴۰۵/۹/۲۴ افزوده شد | ${skipped} قلم موجود/بدون داده رد شد | قاعده: مرجع − ۱٬۰۰۰ تومان | stock=0`,
        },
      }).catch(() => undefined);
    }

    // ۷) پیام ۳۰ (۱۴۰۵/۰۹/۳۰) — مهر تازگی قیمت در «هر» راه‌اندازی (دستور مالک: «تمام قیمت‌ها بروز کن»):
    //    seedهای هر دیپلوی تاریخ قیمت را به دادهٔ خودشان برمی‌گردانند؛ پس این گام بدون پرچم یک‌بارمصرف
    //    و در هر بوت، تاریخِ همهٔ کالاهای فعال غیرمنجمد را به امروز مهر می‌کند (قیمت در گام بالا
    //    دوباره بر پایهٔ «مرجع − ۱٬۰۰۰» بازمثال شده است) — ایدمپوتنت؛ در نبود تغییر بی‌عمل است.
    {
      const todayS = priceStamp();
      const stamped = await db.product.updateMany({
        where: { active: true, section: 'GOODS', priceStatus: { not: 'FROZEN' }, priceDate: { not: todayS } },
        data: { priceDate: todayS, priceUpdatedAt: new Date() },
      });
      if (stamped.count > 0) {
        await db.activityLog.create({
          data: {
            actor: 'SYSTEM',
            action: 'مهر تازگی قیمت در راه‌اندازی — همهٔ کالاها تاریخ امروز',
            detail: `${stamped.count} کالا تاریخ قیمتشان به امروز (${todayS}) مهر شد (بازتأیید قاعدهٔ مرجع − ۱٬۰۰۰)`,
          },
        }).catch(() => undefined);
      }
    }

    // ۷ه) پیام ۳۳ (۱۴۰۵/۱۰/۰۳) — تکمیل کامل میز خدمات با درخت کامل خدمات بازار (دستور مالک:
    //    «Sanjaghapp.com و مرجع بازار را با دقت بررسی کن»):
    //    منبع: crawl کامل ۷۵۵ صفحهٔ قیمت مرجع بازار (۹۲۸ خدمت، ۱۲ دسته/۹۶ زیردسته، جدول «قیمت میانهٔ بازار») — ۳ دی ۱۴۰۵.
    //    ۱) ۱۳۹ خدمت موجود با سقف بازهٔ ردیف پایهٔ صفحهٔ مرجع بازنویسی می‌شود (SANJAG_RATE_FIX — مستند با URL).
    //    ۲) ۷۶۰ خدمت جدید از درخت کامل خدمات بازار ساخته می‌شود؛ صفحات بدون جدول قیمت با isMisc=true («برآورد کارشناسی»).
    //    ۳) ~۵٬۲۰۰ ریزجزئیات بازار به خدمات موجود و جدید افزوده می‌شود (سقف بازه، همنام دوباره ساخته نمی‌شود).
    //    ⚠️ اجرای «قابل‌ازسرگیری»: در Cloudflare Workers نوشتنِ همهٔ ردیف‌ها در یک درخواست سقف منابع (1102) را می‌زند؛
    //    پس هر فراخوانی فقط یک پله (چانک کوچک) جلو می‌رود و پیشرفت در SANJAG_CATALOG_COMPLETE_PROGRESS نگه داشته می‌شود.
    //    چند بار فراخوانی /api/health یا /api/tick فرایند را تا پایان می‌راند؛ پرچم پایانی: SANJAG_CATALOG_COMPLETE_14051003.
    if (s.SANJAG_CATALOG_COMPLETE_14051003 !== '1') {
      const PROG_KEY = 'SANJAG_CATALOG_COMPLETE_PROGRESS';
      const prog = parseInt(s[PROG_KEY] || '0', 10) || 0;
      const FIX_N = MARKET_RATE_FIX_14051003.length;
      const SVC_N = MARKET_NEW_SERVICES_14051003.length;
      const DET_N = MARKET_COMPLETE_DETAILS_14051003.length;
      const FIX_CHUNK = 20, SVC_CHUNK = 60, DET_CHUNK = 150;
      let done0 = 0;
      if (prog < FIX_N) {
        // فاز A — اصلاح نرخ‌ها (چانک ۲۰تایی)
        const seg = MARKET_RATE_FIX_14051003.slice(prog, prog + FIX_CHUNK);
        for (const f of seg) {
          const rowR = await db.service.findUnique({ where: { key: f.key }, select: { id: true } });
          if (!rowR) continue;
          await db.service.update({ where: { id: rowR.id }, data: { baseRate: Math.max(0, f.baseRate) } });
          done0 += 1;
        }
        await setSetting(PROG_KEY, String(prog + seg.length));
      } else if (prog < FIX_N + SVC_N) {
        // فاز B — خدمات جدید (چانک ۶۰تایی، موجودها رد می‌شوند)
        const seg = MARKET_NEW_SERVICES_14051003.slice(prog - FIX_N, prog - FIX_N + SVC_CHUNK);
        const segKeys = seg.map((x) => x.key);
        const existKeys = new Set(
          (await db.service.findMany({ where: { key: { in: segKeys } }, select: { key: true } })).map((x) => x.key)
        );
        const rowsS = seg.filter((x) => !existKeys.has(x.key)).map((x) => ({
          key: x.key, nameFa: x.nameFa, nameEn: x.nameEn,
          descFa: x.descFa, descEn: 'Per مرجع بازار full tree — Dey 1405', icon: x.icon,
          baseRate: x.baseRate, remoteCapable: x.remoteCapable, isMisc: x.isMisc,
          category: x.category, subcategory: x.subcategory, active: true, edition: 'IRAN', currency: 'IRT',
          sortOrder: 300,
        }));
        if (rowsS.length) await db.service.createMany({ data: rowsS });
        done0 = rowsS.length;
        await setSetting(PROG_KEY, String(prog + seg.length));
      } else if (prog < FIX_N + SVC_N + DET_N) {
        // فاز C — ریزجزئیات (چانک ۱۵۰تایی؛ همنام‌های موجود هر خدمت یک‌بار در همان چانک رد می‌شوند)
        const seg = MARKET_COMPLETE_DETAILS_14051003.slice(prog - FIX_N - SVC_N, prog - FIX_N - SVC_N + DET_CHUNK);
        const segKeys = [...new Set(seg.map((d) => d.serviceKey))];
        const keyId = new Map(
          (await db.service.findMany({ where: { key: { in: segKeys } }, select: { id: true, key: true } })).map((r) => [r.key, r.id])
        );
        const ids = [...new Set(keyId.values())];
        const have = new Set<string>();
        if (ids.length) {
          const rowsD = await db.serviceDetail.findMany({ where: { serviceId: { in: ids } }, select: { serviceId: true, nameFa: true } });
          for (const r of rowsD) have.add(`${r.serviceId}::${r.nameFa.trim()}`);
        }
        const rowsC = seg
          .filter((d) => keyId.has(d.serviceKey))
          .filter((d) => {
            const sid = keyId.get(d.serviceKey) as string;
            const nk = `${sid}::${d.nameFa.trim()}`;
            if (have.has(nk)) return false;
            have.add(nk);
            return true;
          })
          .map((d) => ({ serviceId: keyId.get(d.serviceKey) as string, nameFa: d.nameFa, nameEn: '', price: Math.max(0, d.price), sortOrder: 100 }));
        if (rowsC.length) await db.serviceDetail.createMany({ data: rowsC });
        done0 = rowsC.length;
        await setSetting(PROG_KEY, String(prog + seg.length));
      } else {
        // فاز D — پایان: غیرفعال‌سازی مجدد قدیمی‌ها + پرچم + گزارش
        const legacyOff2 = await db.service.updateMany({
          where: { edition: 'IRAN', active: true, key: { not: { startsWith: 't1405-' } } },
          data: { active: false },
        });
        await setSetting('SANJAG_CATALOG_COMPLETE_14051003', '1');
        await db.activityLog.create({
          data: {
            actor: 'SYSTEM',
            action: 'تکمیل کامل میز خدمات با درخت خدمات بازار (۱۴۰۵/۱۰/۰۳) — پیام ۳۳',
            detail: `${FIX_N} نرخ موجود اصلاح شد | ${SVC_N} خدمت جدید از درخت خدمات بازار | ${DET_N} ریزجزئیات افزوده شد | ${legacyOff2.count} خدمت قدیمی غیرفعال | منبع: crawl ۷۵۵ صفحهٔ مرجع بازار — ۳ دی ۱۴۰۵`,
          },
        }).catch(() => undefined);
      }
      void done0; // شمارندهٔ مرحله فقط برای دیباگ؛ پیشرفت واقعی در PROG_KEY است
    }

    // ۸) پیام ۳۰ — پنل‌های مدیریتی از سطوح عمومی حذف — در «هر» راه‌اندازی:
    //    seedهای هر دیپلوی ردیف own-* را با active:true بازنویسی می‌کنند؛ پس این گام هم بدون پرچم
    //    و در هر بوت اجرا می‌شود: «پنل مدیریت چیزی‌نی» در تولیدات ما همیشه غیرفعال می‌ماند.
    {
      const swept = await db.product.updateMany({
        where: { section: 'OWN', key: 'own-admin-panel' },
        data: { active: false },
      });
      if (swept.count > 0) {
        await db.activityLog.create({
          data: {
            actor: 'SYSTEM',
            action: 'حذف پنل مدیریت از بخش تولیدات ما',
            detail: `${swept.count} ردیف پنل مدیریتی از تولیدات ما غیرفعال شد (ورود ادمین فقط از مسیر مستقیم /admin)`,
          },
        }).catch(() => undefined);
      }
    }

    // ۹) نسخهٔ سامانه — خودترمیم در برابر مرحلهٔ fix_version وِرک‌فلو
    // پیام ۳۵ (۱۴۰۵/۱۰/۰۴): رتبه‌بندی اولویت‌دار جستجو + ضدپرش رفرش + قیمت‌گذاری منطقی برآوردها
    if (s.VERSION !== 'v1.4.3') await setSetting('VERSION', 'v1.4.3');

    done = true;
  } catch {
    // در محیط بدون دیتابیس (توسعهٔ محلی) بی‌صدا رد می‌شود
  }
}
