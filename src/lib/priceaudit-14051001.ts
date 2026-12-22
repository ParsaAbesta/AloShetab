// ─── ممیزی قیمت ۱۴۰۵/۱۰/۰۱ (دستور مالک: «بررسی دقیق همهٔ قیمت‌ها و اصلاح») ─────
// اصلاح یک‌بارمصرف مرجع بازار (refPrice) اقلام دارای مرجع منسوخ/ناسازگار؛
// قیمت فروش در bootstrap با همان قاعدهٔ «مرجع − ۱٬۰۰۰ تومان» بازمثال می‌شود.
// گریدها: A = لیست رسمی امروز (انتخاب ۱۰/۱) | B = تجمیع‌گر زنده (ترب/ایمالز) | C = برآورد کارشناسی — نیاز به تأیید مالک.
// کالاهای ofogh فقط refPrice می‌گیرند؛ basePrice (خرید واقعی انبار کامپیوتر افق) دست‌نخورده می‌ماند.

export interface PriceAuditItem {
  key: string;
  refPrice: number;
  basePrice?: number; // فقط برای اقلام تعرفه‌ای (کف بازار بازمثال می‌شود)
  refSource: string;
  grade: "A" | "B" | "C";
}

export const PRICE_AUDIT_14051001_ITEMS: PriceAuditItem[] = [
  { key: 't1405-p001', refPrice: 66000000, basePrice: 59400000, refSource: 'ایمالز/ایران‌جیب — A16 4G 128 (آذر-دی ۱۴۰۵)', grade: 'B' },
  { key: 't1405-p002', refPrice: 81440000, basePrice: 73300000, refSource: 'انتخاب — لیست رسمی بازار ۱۴۰۵/۱۰/۱', grade: 'A' },
  { key: 't1405-p003', refPrice: 161600000, basePrice: 145400000, refSource: 'ترب — قیمت زنده دی ۱۴۰۵', grade: 'B' },
  { key: 't1405-p004', refPrice: 153500000, basePrice: 138200000, refSource: 'انتخاب — لیست رسمی بازار ۱۴۰۵/۱۰/۱', grade: 'A' },
  { key: 't1405-p005', refPrice: 118000000, basePrice: 106200000, refSource: 'برآورد هم‌خانواده از A36-256=۱۳۴M (پارسینه ۱۰/۱)', grade: 'C' },
  { key: 't1405-p007', refPrice: 145000000, basePrice: 130500000, refSource: 'انتخاب — لیست رسمی بازار ۱۴۰۵/۱۰/۱', grade: 'A' },
  { key: 't1405-p009', refPrice: 260000000, basePrice: 234000000, refSource: 'برآورد: بین آیفون۱۶=۲۳۴.۵M و کف ترب NA=۲۷۸M', grade: 'C' },
  { key: 't1405-p010', refPrice: 234540000, basePrice: 211100000, refSource: 'انتخاب — لیست رسمی بازار ۱۴۰۵/۱۰/۱', grade: 'A' },
  { key: 'laptop-lenovo-v15-g4', refPrice: 147000000, basePrice: 132300000, refSource: 'برآورد از V15 G4 i5-13420H 24GB/512=۱۵۵.۹M ایمالز ۲۸ آذر', grade: 'C' },
  { key: 'ofogh-ram-desktop-16gb', refPrice: 24500000, refSource: 'ایمالز — کینگستون KVR DDR4 16GB از ۲۴.۵M (دی ۱۴۰۵)', grade: 'B' },
  { key: 'ofogh-battery-lenovo', refPrice: 4000000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-psu-650w', refPrice: 7000000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-printer-l3252', refPrice: 32000000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-flash-128gb', refPrice: 1600000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-fan-laptop', refPrice: 1500000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-dualsense', refPrice: 10000000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-lcd-156-fhd', refPrice: 8500000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-keyboard-asus', refPrice: 3000000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-headset-gaming', refPrice: 4500000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
  { key: 'ofogh-webcam-fhd', refPrice: 3000000, refSource: 'برآورد کارشناسی بازار تهران — دی ۱۴۰۵ (نیاز به تأیید مالک)', grade: 'C' },
];
