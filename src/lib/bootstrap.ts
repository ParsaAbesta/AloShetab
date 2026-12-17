// ─── v1.1: بوت‌استراپ یک‌بارمصرف — حساب مالک/ادمین، کد معرف مدیر (OwnerCode)، نسخه ──
// ایدمپوتنت و سبک: از مسیرهای ورود (پنل مدیریت/پنل همکار)، /api/health و کرن شبانه /api/tick
// صدا زده می‌شود؛ رکوردها فقط اگر نبودند ساخته می‌شوند. هرگز رکورد موجود را بازنویسی نمی‌کند.
import { db } from '@/lib/db';
import { hashPass } from '@/lib/adminAuth';
import { getSettings, setSetting } from '@/lib/settings';
import { isPriceFresh, freshCutoffJalaliKey, priceStamp } from '@/lib/inventory';
import { PRICE_FRESH_FROM_DEFAULT } from '@/lib/constants';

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
    }

    // ۳) نسخهٔ عمومی — اگر تنظیم نسخه ثبت نشده، v1.1
    if (!s.VERSION) await setSetting('VERSION', 'v1.1');

    // ۴) پلن ۱۹ (۱۴۰۵/۰۹/۲۷) — مهاجرت یک‌بارمصرف «پلن جدید تقسیم سهم» + قاعدهٔ قیمت میز کالا:
    //    • نرخ‌های جدید: سهم همکار ۶۶٪ | حق معرف ۵۰٪ سود خالص | تخفیف خرید اول ۲۰۰٬۰۰۰ تومان
    //    • قیمت کالا = مرجع بازار (refPrice تازه) − ۱٬۰۰۰ تومان — فقط افزایش (گوه به بالا)
    //    • با flag PLAN19_MIGRATED فقط یک‌بار اجرا می‌شود؛ idempotent و غیرمخرب
    if (s.PLAN19_MIGRATED !== '1') {
      await setSetting('SERVICES_EXPERT_PCT', '66'); // سهم همکار انجام‌دهنده — ۶۶٪ مبلغ کل دریافتی
      await setSetting('REFERRER_OF_NET_PCT', '50'); // حق معرف — ۵۰٪ سود خالص چیزی‌نی
      await setSetting('FIRST_INVOICE_DISCOUNT_AMT', '200000'); // تخفیف ثابت خرید اول با کد معرف
      await setSetting('GOODS_MARKET_UNDERCUT', '1000'); // فروش کالا = مرجع بازار − ۱٬۰۰۰ تومان

      const cutoff = freshCutoffJalaliKey(s.PRICE_FRESH_FROM || PRICE_FRESH_FROM_DEFAULT);
      const undercut = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const goods = await db.product.findMany({
        where: { active: true, section: 'GOODS', priceStatus: 'ACTIVE' },
        select: { id: true, price: true, refPrice: true, priceDate: true, priceRule: true },
      });
      const today = priceStamp();
      let bumped = 0, aligned = 0;
      for (const p of goods) {
        if (!p.refPrice || p.refPrice <= 0) continue;
        if (!isPriceFresh(p.priceDate, cutoff)) continue;
        const target = Math.max(1000, Math.round((p.refPrice - undercut) / 1000) * 1000);
        if (target > p.price) {
          await db.product.update({
            where: { id: p.id },
            data: { price: target, priceRule: 'PLAN19-MARKET-UNDERCUT', priceDate: today, priceUpdatedAt: new Date() },
          });
          bumped += 1;
        } else if (p.priceRule !== 'PLAN19-MARKET-UNDERCUT') {
          await db.product.update({ where: { id: p.id }, data: { priceRule: 'PLAN19-MARKET-UNDERCUT' } });
          aligned += 1;
        }
      }
      await setSetting('VERSION', 'v1.3.0'); // پلن ۱۹ — نسخهٔ جدید سامانه
      await setSetting('PLAN19_MIGRATED', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'مهاجرت پلن ۱۹ اعمال شد',
          detail: `قیمت ${bumped} کالا به «مرجع بازار − ۱٬۰۰۰ تومان» افزایش یافت | ${aligned} قلم فقط قاعده‌دار شد | نرخ‌ها: همکار ۶۶٪، حق معرف ۵۰٪ سود خالص، تخفیف خرید اول ۲۰۰٬۰۰۰ تومان`,
        },
      }).catch(() => undefined);
    }

    // ۵) پلن ۱۹ (۱۴۰۵/۰۹/۲۷) — هم‌ترازسازی یک‌بارمصرف قیمت کالا با قاعدهٔ اصلی مالک:
    //    «قیمت هر کالا فقط ۱٬۰۰۰ تومان زیر مرجع بازار» — این هم‌ترازسازی یک‌بارِ آغازین است
    //    (حتی اگر قیمت قبلی بالاتر از مرجع فعلی باشد — رفع وضعیت‌های کهنه‌ای که با
    //    قاعدهٔ «فقط افزایش» بالا مانده بودند و با وعدهٔ برند «۱٬۰۰۰ تومان زیر دیجی‌کالا»
    //    نمی‌خواندند). پس از این مرحله، اتوماسیون ترمینال بازار با گوهٔ به بالا ادامه می‌دهد:
    //    افزایش‌ها اعمال، کاهش‌ها نادیده گرفته می‌شوند.
    if (s.PLAN19_PRICE_ALIGN !== '1') {
      const cutoff = freshCutoffJalaliKey(s.PRICE_FRESH_FROM || PRICE_FRESH_FROM_DEFAULT);
      const undercut = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const goods2 = await db.product.findMany({
        where: { active: true, section: 'GOODS', priceStatus: 'ACTIVE' },
        select: { id: true, price: true, refPrice: true, priceDate: true, priceRule: true },
      });
      const today2 = priceStamp();
      let fixed = 0, flagged = 0;
      for (const p of goods2) {
        if (!p.refPrice || p.refPrice <= 0) continue;
        if (!isPriceFresh(p.priceDate, cutoff)) continue;
        const target = Math.max(1000, Math.round((p.refPrice - undercut) / 1000) * 1000);
        if (target !== p.price) {
          await db.product.update({
            where: { id: p.id },
            data: { price: target, priceRule: 'PLAN19-MARKET-UNDERCUT', priceDate: today2, priceUpdatedAt: new Date() },
          });
          fixed += 1;
        } else if (p.priceRule !== 'PLAN19-MARKET-UNDERCUT') {
          await db.product.update({ where: { id: p.id }, data: { priceRule: 'PLAN19-MARKET-UNDERCUT' } });
          flagged += 1;
        }
      }
      await setSetting('VERSION', 'v1.3.1');
      await setSetting('PLAN19_PRICE_ALIGN', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'هم‌ترازسازی قیمت میز کالا با قاعدهٔ «مرجع بازار − ۱٬۰۰۰ تومان»',
          detail: `قیمت ${fixed} کالا هم‌تراز شد (از جمله موارد بالاتر از مرجع بازار) | ${flagged} قلم فقط قاعده‌دار شد | از این پس اتوماسیون: فقط افزایش لحاظ می‌شود`,
        },
      }).catch(() => undefined);
    }

    // ۶) پلن ۱۹ (۱۴۰۵/۰۹/۲۷) — هم‌ترازسازی تکمیلی: اقلام PENDING_REVIEW (در انتظار تأیید ادمین)
    //    این اقلام مرجع بازار تازه دارند ولی قیمتشان «برآورد انبار» مانده بود و قاعدهٔ
    //    «۱٬۰۰۰ تومان زیر مرجع بازار» را نمی‌خواند؛ با پرچم PLAN19_PRICE_ALIGN2 قیمتشان
    //    دقیقاً با همان قاعده تنظیم و وضعیت‌شان به ACTIVE برمی‌گردد (مشمول اتوماسیون آینده).
    if (s.PLAN19_PRICE_ALIGN2 !== '1') {
      const cutoff3 = freshCutoffJalaliKey(s.PRICE_FRESH_FROM || PRICE_FRESH_FROM_DEFAULT);
      const undercut3 = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
      const goods3 = await db.product.findMany({
        where: { active: true, section: 'GOODS', priceStatus: 'PENDING_REVIEW' },
        select: { id: true, price: true, refPrice: true, priceDate: true },
      });
      const today3 = priceStamp();
      let fixed3 = 0;
      for (const p of goods3) {
        if (!p.refPrice || p.refPrice <= 0) continue;
        if (!isPriceFresh(p.priceDate, cutoff3)) continue;
        const target = Math.max(1000, Math.round((p.refPrice - undercut3) / 1000) * 1000);
        await db.product.update({
          where: { id: p.id },
          data: { price: target, priceRule: 'PLAN19-MARKET-UNDERCUT', priceDate: today3, priceUpdatedAt: new Date(), priceStatus: 'ACTIVE' },
        });
        fixed3 += 1;
      }
      await setSetting('VERSION', 'v1.3.2');
      await setSetting('PLAN19_PRICE_ALIGN2', '1');
      await db.activityLog.create({
        data: {
          actor: 'SYSTEM',
          action: 'هم‌ترازسازی تکمیلی اقلام در انتظار تأیید — پلن ۱۹',
          detail: `${fixed3} کالای PENDING_REVIEW با قاعدهٔ «مرجع بازار − ۱٬۰۰۰ تومان» قیمت‌گذاری و فعال شد`,
        },
      }).catch(() => undefined);
    }

    done = true;
  } catch {
    // در محیط بدون دیتابیس (توسعهٔ محلی) بی‌صدا رد می‌شود
  }
}
