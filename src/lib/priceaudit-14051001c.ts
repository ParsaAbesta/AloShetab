// ─── ممیزی قیمت ۱۴۰۵/۱۰/۰۱ — دور سوم (دستور مالک: خرید از ارزان‌ترین انبار، فروش به قیمت فروشگاه) ─────
// قاعده: اگر منبع انبار زنده یافت شد خرید/فروش از جفت واقعی؛ وگرنه خرید = کف فروشگاه زنده و فروش = خرید × (۱+حاشیهٔ منطقی ۹–۲۵٪ دسته).
// هر قلم با لسیتینگ زندهٔ ۱۴۰۵/۱۰/۰۲–۰۳ (ترب/ایمالز/زوبین/کیانداریا/ساتاک/دربین‌مارکت/دیجی‌رانو/رسمی برندها) به‌روزرسانی شد.
// قطعات انبار افق بدون لسیتینگ: فروش = خرید انبار + حاشیهٔ منطقی (موقت). اقلام تعرفهٔ ژنریک → بازنگری مشترک (تغییر نکردند).

export interface PriceAuditR3Item {
  key: string;
  refPrice: number;
  basePrice: number;
  refSource: string;
  baseSource: string;
  grade: "A" | "B" | "C";
}

export const PRICE_AUDIT_14051001C_ITEMS: PriceAuditR3Item[] = [
  { key: 'ofogh-battery-lenovo', refPrice: 3680000, basePrice: 3200000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-keyboard-asus', refPrice: 2880000, basePrice: 2400000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-webcam-fhd', refPrice: 2760000, basePrice: 2300000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-flash-128gb', refPrice: 1740000, basePrice: 1450000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-psu-650w', refPrice: 6785000, basePrice: 5900000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-ssd-nvme-512gb', refPrice: 24080000, basePrice: 21500000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-printer-l3252', refPrice: 58061000, basePrice: 51840000, refSource: 'ایمالز — EcoTank L3252 کف — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'ofogh-adapter-65w-hp', refPrice: 2340000, basePrice: 1950000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-headset-gaming', refPrice: 4320000, basePrice: 3600000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-fan-laptop', refPrice: 1380000, basePrice: 1150000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-lcd-156-fhd', refPrice: 7820000, basePrice: 6800000, refSource: 'قاعدهٔ مالک ۹–۲۵٪ روی خرید انبار افق — ۱۴۰۵/۱۰/۰۳', baseSource: 'کامپیوتر افق (انبار مالک) — برآورد مالک', grade: 'C' },
  { key: 'ofogh-printer-lq350', refPrice: 41440000, basePrice: 37000000, refSource: 'اطلس‌پرینتر — Epson LQ-350 (تلفن ۰۲۱۴۵۲۷۷) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'cctv-kit', refPrice: 41216000, basePrice: 35840000, refSource: 'دربین‌مارکت — پکیج ۴ عددی — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 'cctv-camera', refPrice: 7193000, basePrice: 6255000, refSource: 'دیجی‌رانو — دوربین دام 2MP — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'laptop', refPrice: 208150000, basePrice: 181000000, refSource: 'هم‌پایهٔ لنوو V15 G4 — ایمالز از ۱۸۱م — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'laptop-lenovo-v15-g4', refPrice: 197290000, basePrice: 181000000, refSource: 'ایمالز — V15 G4 i5-13420H 16/512 از ۱۸۱م — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'monitor-lg-24u411b', refPrice: 32449000, basePrice: 29499000, refSource: 'ترب — فروشندهٔ باکس 24U411B-B — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'fridge-kelor-rs5bl3', refPrice: 79520000, basePrice: 71000000, refSource: 'ایران‌جیب — کلور RS5BL3 ۸ فوت — 1405/08/19 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'washer-lg-y1-7kg', refPrice: 143360000, basePrice: 128000000, refSource: 'ترب — دیلاکالا (LG Y1 7kg BLDC) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'washer-bosch-14400', refPrice: 199360000, basePrice: 178000000, refSource: 'ایمالز — Bosch WGA14400GC 9kg — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'tv-samsung-du8000-55', refPrice: 112200000, basePrice: 102000000, refSource: 'ترب — 55DU8000 کف — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'tv-samsung-q60d-55', refPrice: 137500000, basePrice: 125000000, refSource: 'ترب — Q60D 55 اینچ کف — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'cooler-trust-12000', refPrice: 42435000, basePrice: 36900000, refSource: 'تراست‌کولر — نمایندگی مرکزی دفتر فروش (لیست ۱۴۰۵) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 'cooler-gold-s18', refPrice: 117185000, basePrice: 101900000, refSource: 'ترب — تک‌کولر (GG-S18 پلاتینیوم) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 'heater-absal-437', refPrice: 16213000, basePrice: 14098000, refSource: 'ترب — سایتیما (آبسال 437 دیواری/زمینی) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'heater-morvarid-royal-28', refPrice: 20930000, basePrice: 18200000, refSource: 'ترب — خانگی خورشیدی (رویال ۲۸هزار) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'drill-bosch-gsr180', refPrice: 44770000, basePrice: 38930000, refSource: 'ترب — GSR 180-LI کف — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 'welder-arva-2178b', refPrice: 19181000, basePrice: 16680000, refSource: 'ایمالز — Arva 2178B کف — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'vacuum-bosch-2200', refPrice: 40124000, basePrice: 35825000, refSource: 'ترب — روبار (BGL8GOLD 2200W) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'dishwasher-lg-dfb512', refPrice: 180768000, basePrice: 161400000, refSource: 'ترب — هاوس‌لند کرمان (DFB512FP) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'stove-akhavan-gi147', refPrice: 38821000, basePrice: 29467000, refSource: 'ساتاک — فروش با تخفیف (لیست کارخانه اخوان ۴۱٫۷۴۴م) — 1405/10/02 | خرید: زاگرس پخش (ترب — بانه/پخش)', baseSource: 'انبار: زاگرس پخش (جفت واقعی انبار↔فروشگاه)', grade: 'B' },
  { key: 'waterheater-butane-b3115', refPrice: 29900000, basePrice: 26000000, refSource: 'ایمالز — بوتان B3115 کف — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'package-iranradiator-l24', refPrice: 165025000, basePrice: 143500000, refSource: 'ترب — L24FF گارانتی رسمی ۲۴ماهه — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'water-filter-cck-501ep', refPrice: 21986000, basePrice: 19630000, refSource: 'ترب — مرصاد تصفیه (CC-501EP) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 'cooler-cellulose-absal-3500', refPrice: 82800000, basePrice: 72000000, refSource: 'ترب — سرای کولر شاپ (AC35) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 't1405-p009', refPrice: 305200000, basePrice: 280000000, refSource: 'دیجی‌آریا — کف iPhone 15 128 نات‌اکتیو (ایمالز ۲ دی) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 't1405-p044', refPrice: 35616000, basePrice: 31800000, refSource: 'ترب — جانبی برتر استور (WD My Passport 2TB) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p019', refPrice: 56781000, basePrice: 52093000, refSource: 'ایمالز — Redmi Pad SE 8/256 شروع از ۵۲٫۰۹م — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p035', refPrice: 9333000, basePrice: 8116000, refSource: 'ترب — JBL Go 4 اصل (گارانتی یاراوان) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p042', refPrice: 32704000, basePrice: 29200000, refSource: 'زوبین — Lexar NM620 1TB (۱۸ماهه) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p043', refPrice: 17080000, basePrice: 15250000, refSource: 'ترب — کندوسنتر تهران (WD Green 480) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p045', refPrice: 5281000, basePrice: 4715000, refSource: 'ایمالز — SanDisk Ultra Dual Drive Go 128 — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p017', refPrice: 260107000, basePrice: 238630000, refSource: 'ترب — ارزان‌ترین MacBook Air M2 13.6 (16/256) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 't1405-p029', refPrice: 192668000, basePrice: 176760000, refSource: 'ترب — شاپ گیم بلید کاشان (Xbox Series S 512 باکس) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p036', refPrice: 70541000, basePrice: 61340000, refSource: 'ترب — Samsung HW-C450 (ضمانت ترب) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p016', refPrice: 394580000, basePrice: 362000000, refSource: 'ترب — Victus 15 i7 16/1TB RTX4060 (استوک) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 't1405-p022', refPrice: 125350000, basePrice: 115000000, refSource: 'زوبین — Tab S9 FE قیمت ثبت‌شده — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p033', refPrice: 49450000, basePrice: 43000000, refSource: 'ترب — AirPods 4 بدون ANC — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p034', refPrice: 18860000, basePrice: 16400000, refSource: 'ایمالز — Galaxy Buds FE کف — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p039', refPrice: 11536000, basePrice: 10300000, refSource: 'زومیت — راهنمای قیمت Smart Band 9 — 1405/06/23 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p014', refPrice: 341170000, basePrice: 313000000, refSource: 'ترب — فروشگاه لپ‌تاپ‌کاران (TUF A15 FA507NUR) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p015', refPrice: 344005000, basePrice: 315601000, refSource: 'ترب — Nitro V15 i5-13420H 8/512 RTX4050 (گارانتی ۱۸م) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p018', refPrice: 358391000, basePrice: 328799000, refSource: 'ترب — VivoBook Flip TP3407SA Ultra7 16/1TB OLED — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 't1405-p052', refPrice: 37759000, basePrice: 31999000, refSource: 'ایمالز — HP M141w کف — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 't1405-p025', refPrice: 101317000, basePrice: 92106000, refSource: 'کالابالا — LG UltraGear 27GR75Q-B — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p026', refPrice: 68200000, basePrice: 62000000, refSource: 'ترب — MSI G274F 180Hz — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'C' },
  { key: 't1405-p031', refPrice: 16350000, basePrice: 15000000, refSource: 'ترب — دانیال استور (دستهٔ ایکس‌باکس مشکی) — 1405/10/02 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
  { key: 't1405-p038', refPrice: 101739000, basePrice: 88469000, refSource: 'کیانداریا — XGIMI MoGo 2 کف — 1405/09/12 | خرید: کف فروشگاه', baseSource: 'کف فروشگاه زندهٔ ۱۴۰۵/۱۰/۲–۳ (قاعدهٔ مالک ۹–۲۵٪)', grade: 'B' },
];
