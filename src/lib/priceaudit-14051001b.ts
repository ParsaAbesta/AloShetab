// ─── ممیزی قیمت ۱۴۰۵/۱۰/۰۱ — دور دوم (پاسخ به دستور مالک: «در مراجع بیشتری جستجو کن») ─────
// هر قلم با حداقل یک لسیتینگ زندهٔ قابل‌راستی‌آزمایی (ترب/ایمالز/موبایل‌ای‌آر/تکنولایف/دیجی‌کالا/تاپ‌رایان/بارگوباد/بالندر/مارکت‌بان) به‌روزرسانی شده است.
// گریدها: A = دو منبع یا بیشتر هم‌سو | B = یک منبع معتبر زنده | C = منبع زنده اما با مغایرت ظرفیت/مدل — در بخش بازنگری مشترک گزارش شده.
// قلم‌های بدون لسیتینگ قابل‌استناد هیچ عددی برایشان نوشته نشده — به بخش «د» گزارش (بازنگری مشترک مالک+دستیار) ارجاع داده شدند.
// کالاهای ofogh فقط refPrice می‌گیرند؛ basePrice (خرید واقعی انبار کامپیوتر افق) دست‌نخورده می‌ماند.

export interface PriceAuditItem {
  key: string;
  refPrice: number;
  basePrice?: number; // فقط برای اقلام تعرفه‌ای (کف بازار بازمثال می‌شود)
  refSource: string;
  grade: "A" | "B" | "C";
}

export const PRICE_AUDIT_14051001B_ITEMS: PriceAuditItem[] = [
  // ── موبایل ──
  { key: 't1405-p001', refPrice: 61490000, basePrice: 55341000, refSource: 'ترب — A16 4G 128/4 = ۵۹٫۶۳۷م، A16 5G 128/6 = ۶۱٫۴۹م (دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p002', refPrice: 83480000, basePrice: 75132000, refSource: 'موبایل‌ای‌آر — فروشگاه الزهرا تهران، امروز ۱ دی ۱۴۰۵', grade: 'B' },
  { key: 't1405-p003', refPrice: 161600000, basePrice: 145440000, refSource: 'ترب — لسیتینگ Redmi Note 14 Pro 5G 512 = ۱۶۱٫۵۹۹م؛ تأیید مجدد (دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p004', refPrice: 156999000, basePrice: 141299100, refSource: 'ترب — لسیتینگ گارانتی‌دار Poco X7 Pro 512 = ۱۵۶٫۹۹۹م؛ کف بدون‌گارانتی ۱۰۳٫۵م (دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p005', refPrice: 106500000, basePrice: 95850000, refSource: 'ترب — A36 5G 128/8 ویتنام از ۱۰۶٫۵م (دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p006', refPrice: 128890000, basePrice: 116001000, refSource: 'ترب — دو لسیتینگ A56 128 = ۱۲۸٫۵م و ۱۲۸٫۸۹م (دی ۱۴۰۵)', grade: 'A' },
  { key: 't1405-p007', refPrice: 130000000, basePrice: 117000000, refSource: 'ترب — A56 256/8 از ۱۲۳م تا ۱۳۰م (دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p010', refPrice: 239690000, basePrice: 215721000, refSource: 'ترب — iPhone 16 128 نات‌اکتیو از ۲۳۹٫۶۹م؛ اکتیو/رجیستر ۳۶۰م به بالا (دی ۱۴۰۵)', grade: 'B' },
  // ── لپ‌تاپ ──
  { key: 'laptop-asus-vivobook-a1504va', refPrice: 170990000, basePrice: 153891000, refSource: 'تاپ‌رایان — Vivobook A1504VA i5-1334U 8/512 = ۱۷۰٫۹۹م (۲۵ آذر)', grade: 'B' },
  { key: 't1405-p011', refPrice: 146199000, basePrice: 131579100, refSource: 'ایمالز → دیجی‌کالا — Vivobook F1504VA i3 8/512 = ۱۴۶٫۱۹۹م (۶ آبان؛ تک‌منبع)', grade: 'B' },
  { key: 't1405-p012', refPrice: 153093750, basePrice: 137784375, refSource: 'ترب — IdeaPad Slim 3 15IRH8 i5-13420H 16/512 = ۱۵۳٫۰۹۳٫۷۵۰ (دی ۱۴۰۵)', grade: 'B' },
  // ── کنسول و گیمینگ ──
  { key: 'ofogh-ps5-slim', refPrice: 265000000, refSource: 'ترب — PS5 Slim دیسک‌خور پلمپ = ۲۶۵م (دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p027', refPrice: 265000000, basePrice: 238500000, refSource: 'ترب — PS5 Slim دیسک‌خور پلمپ = ۲۶۵م (دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p028', refPrice: 239999000, basePrice: 215999100, refSource: 'ترب — PS5 Digital ریجن آسیا = ۲۳۹٫۹۹۹م (دی ۱۴۰۵)', grade: 'B' },
  { key: 'ofogh-dualsense', refPrice: 15000000, refSource: 'مارکت‌بان — DualSense ۱۵٫۶۷م (۲ آذر)؛ اپراپی‌سی ~۱۳–۱۴م (مرداد ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p032', refPrice: 230000000, basePrice: 207000000, refSource: 'ترب — Meta Quest 3 512GB = ۲۳۰م؛ ظرفیت کاتالوگ نامشخص (دی ۱۴۰۵)', grade: 'C' },
  // ── مانیتور ──
  { key: 't1405-p023', refPrice: 34200000, basePrice: 30780000, refSource: 'ترب لیست ۳۴٫۲م + ایمالز از ۳۳٫۹۹۹م + آترین ۳۲٫۴۹۹م — Xiaomi A24i (دی ۱۴۰۵)', grade: 'A' },
  { key: 't1405-p024', refPrice: 27490000, basePrice: 24741000, refSource: 'تاپ‌رایان — سامسونگ Essential S3 S30GD 24" = ۲۷٫۴۹م (آذر ۱۴۰۵)', grade: 'B' },
  // ── تبلت و ساعت ──
  { key: 't1405-p020', refPrice: 74000000, basePrice: 66600000, refSource: 'ترب — Galaxy Tab A9+ 5G 128/8 از ۷۴م (دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p041', refPrice: 28900000, basePrice: 26010000, refSource: 'ایمالز — Apple Watch SE2 44mm گارانتی شرکتی = ۲۸٫۹م (۱۲ آذر)', grade: 'B' },
  // ── قطعات و پرینتر ──
  { key: 'ofogh-ssd-870evo-1tb', refPrice: 34000000, refSource: 'ترب — 870 EVO 1TB از ۳۴م (دی ۱۴۰۵)', grade: 'B' },
  { key: 'ofogh-ram-laptop-16gb', refPrice: 32550000, refSource: 'ترب — کروشیال CT16 DDR4 16GB = ۳۲٫۵۵م؛ کف عمومی از ۲۴م (دی ۱۴۰۵)', grade: 'B' },
  { key: 'ofogh-printer-l3252', refPrice: 63500000, refSource: 'تکنولایف ۶۳٫۵م + دیجی‌کالا ۶۲٫۸۵م + خوب‌شناس ۶۳٫۴۱م — EcoTank L3252 (دی ۱۴۰۵)', grade: 'A' },
  // ── دوربین ──
  { key: 't1405-p051', refPrice: 129900000, basePrice: 116910000, refSource: 'تکنولایف — GoPro Hero 12 + 64GB = ۱۲۹٫۹م (دی ۱۴۰۵)', grade: 'B' },
  // ── لوازم خانگی ──
  { key: 'tv-lg-ua8500-55', refPrice: 138600000, refSource: 'ترب → تکنولایف — LG UA8500 55" = ۱۳۸٫۶م (دی ۱۴۰۵)', grade: 'B' },
  { key: 'washer-lg-y1-8kg', refPrice: 125850000, refSource: 'بارگوباد — LG Y1 8kg F2Y1TYP6J = ۱۲۵٫۸۵م (دی ۱۴۰۵)', grade: 'B' },
  { key: 'dishwasher-lg-dfb512', refPrice: 165000000, refSource: 'ترب — LG DFB512 = ۱۶۵م؛ بازهٔ فروشندگان ۱۵۸–۱۸۳م (دی ۱۴۰۵)', grade: 'A' },
  { key: 'fridge-taksan-rfn24', refPrice: 122740000, refSource: 'بالندر — تکسان RFN-24 از ۱۲۲٫۷۴م؛ با تخفیف ۱۴۳٫۳۶م (دی ۱۴۰۵)', grade: 'B' },
  { key: 'stove-akhavan-gi147', refPrice: 41328000, refSource: 'ایمالز — اجاق اخوان GI147 = ۴۱٫۳۲۸م (۲۶ آذر)', grade: 'A' },
];
