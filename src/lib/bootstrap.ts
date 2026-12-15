// ─── v1.1: بوت‌استراپ یک‌بارمصرف — حساب مالک/ادمین، کد معرف مدیر (OwnerCode)، نسخه ──
// ایدمپوتنت و سبک: از مسیرهای ورود (پنل مدیریت/پنل همکار)، /api/health و کرن شبانه /api/tick
// صدا زده می‌شود؛ رکوردها فقط اگر نبودند ساخته می‌شوند. هرگز رکورد موجود را بازنویسی نمی‌کند.
import { db } from '@/lib/db';
import { hashPass } from '@/lib/adminAuth';
import { getSettings, setSetting } from '@/lib/settings';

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

    done = true;
  } catch {
    // در محیط بدون دیتابیس (توسعهٔ محلی) بی‌صدا رد می‌شود
  }
}
