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
            detail: `${fixed} کالا هم‌تراز شد | ${flagged} قلم فقط قاعده‌دار شد | نسخه: v1.3.2`,
          },
        }).catch(() => undefined);
      }
    }

    // ۶) نسخهٔ سامانه — خودترمیم در برابر مرحلهٔ fix_version وِرک‌فلو (v1.0.1)
    if (s.VERSION !== 'v1.3.2') await setSetting('VERSION', 'v1.3.2');

    done = true;
  } catch {
    // در محیط بدون دیتابیس (توسعهٔ محلی) بی‌صدا رد می‌شود
  }
}
