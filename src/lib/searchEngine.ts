// ─── پیام ۳۳ (۱۴۰۵/۱۰/۰۳): موتور جستجوی مشترک میز خدمات + جستجوی سراسری هلدینگ ───
// رفع باگ جستجوی میز خدمات به دستور مالک (پیام ۳۳): با تست تجربی روی دادهٔ زنده ثابت شد که
//   • جستجوهای پرتکرار ۴۰ تا ۸۲ نتیجهٔ بی‌ربط می‌دادند («نصب ویندوز»→۴۶، «روتر»→۱۶ بدون حتی یک روتر،
//     «مودم»→نصب شیشه دودی خودرو، «در تهران»→۸۲، «سلام»→۱۳، «کاشت ناخن»→کاشت چمن و ...)
//   • جستجوهای محاوره‌ایِ واقعی هیچ نتیجه‌ای نمی‌دادند («اتوبار»→۰، «بارکدخوان»→۰، «تخلیه چاه»→کارگر بارگیری!)
// سه قاعدهٔ اصلاحی:
//   ۱) واژه‌های عمومی (نصب/تعمیر/خدمات/...) وزن ×۰٫۴ می‌گیرند تا تطبیقِ فقط-عمومی زیر آستانه بماند
//   ۲) آستانهٔ نمایش ۵۰ — تطبیق‌های فازی ضعیف (امتیاز ۴۰ و ۴۶) حذف می‌شوند
//   ۳) مترادف‌های عبارتی و محاوره‌ای (اتوبار→باربری/اسباب‌کشی، بارکدخوان→بارکد، تخلیه چاه→فاضلاب/لوله‌بازکنی، ...)
// رفتار مرجع (الگوبرداری از سنجاق sanjagh.pro): نتایج کم، دقیق و عنوان‌محور + گشت‌وگذار دسته‌محور.
// بدون وابستگی به React — هم سمت کلاینت (Catalog) و هم سمت سرور (/api/search) مصرف می‌شود.

/** نرمال‌سازی فارسی: ي/ی و ك/ک عربی → فارسی، أ/إ/آ → ا، ة → ه، نیم‌فاصله → فاصله،
 *  حذف اعراب و کشیده و کاراکترهای کنترلی، فشرده‌سازی فاصله‌ها، lowercase برای لاتین. */
export function normalizeFa(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // اعراب، تنوین، کشیده
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '') // کنترل‌کاراکترهای جهت
    .replace(/\u064A|\u0649/g, '\u06CC') // ي ی عربی → ی فارسی
    .replace(/\u0643/g, '\u06A9') // ك → ک
    .replace(/\u0623|\u0625|\u0622/g, '\u0627') // أ إ آ → ا
    .replace(/\u0629/g, '\u0647') // ة → ه
    .replace(/\u200C/g, ' ') // نیم‌فاصله → فاصله
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** فاصلهٔ لونشتاین با سقف (بدون وابستگی) — برای تطبیق فازی توکن‌های ≥۴ حرف */
function levenshtein(a: string, b: string, cap: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const m = a.length;
  const n = b.length;
  let prev = new Array<number>(n + 1);
  let cur = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= n; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > cap) return cap + 1; // خروج زودهنگام
    const tmp = prev;
    prev = cur;
    cur = tmp;
  }
  return prev[n];
}

/** مترادف‌های پرکاربرد مشتریان — تطبیق دوسویه (کلید ↔ مترادف‌ها)
 *  پیام ۳۳: مترادف‌های محاوره‌ای واقعی که در تست زنده صفر نتیجه می‌دادند اضافه شدند. */
const SYNONYMS: Record<string, string[]> = {
  'لباسشویی': ['کارواش', 'ماشین لباسشویی'],
  'کولر': ['اسپلیت', 'گازی', 'آبی'],
  'پکیج': ['شوفاژ', 'بوتان', 'رادیاتور'],
  'یخچال': ['فریزر', 'ساید بای ساید'],
  'جک': ['پارکینگ', 'درب اتوماتیک', 'ریموت'],
  'دوربین': ['مداربسته', 'cctv', 'نظارتی'],
  'تی\u200cوی': ['تلویزیون', 'tv'],
  'لوله': ['تاسیسات', 'شیرآلات', 'لوله کشی', 'تخلیه چاه'],
  'برق': ['برقکاری', 'تاسیسات', 'سیم کشی', 'برق ساختمان'],
  // ── پیام ۳۳ — جستجوهای محاوره‌ای که قبلاً گم می‌شدند ──
  'اتوبار': ['باربری', 'اسباب کشی', 'حمل بار', 'نیسان', 'حمل اثاثیه'],
  'باربری': ['اتوبار', 'حمل بار', 'اسباب کشی', 'نیسان'],
  'اثاثیه': ['اسباب کشی', 'حمل بار', 'باربری', 'اتوبار', 'نیسان'],
  'اسباب کشی': ['باربری', 'اتوبار', 'حمل بار', 'نیسان'],
  'بارکدخوان': ['بارکد', 'بارکدزن', 'فروشگاهی'],
  'بارکدزن': ['بارکد', 'بارکدخوان', 'فروشگاهی'],
  'تخلیه': ['فاضلاب', 'چاه', 'لوله بازکنی', 'لوله کشی'],
  'چاه': ['فاضلاب', 'تخلیه', 'لوله بازکنی'],
  'تخلیه چاه': ['فاضلاب', 'لوله بازکنی', 'لوله کشی'],
  'کامپیوتر': ['رایانه', 'لپ تاپ', 'لپتاپ', 'سیستم'],
  'لپ تاپ': ['لپتاپ', 'کامپیوتر', 'رایانه'],
  'لپتاپ': ['لپ تاپ', 'کامپیوتر', 'رایانه'],
  'روتر': ['شبکه', 'وای فای', 'مودم', 'کابل کشی'],
  'مودم': ['شبکه', 'وای فای', 'روتر', 'کابل کشی'],
  'گلاس': ['گلس', 'شیشه', 'صفحه نمایش'],
  'گلس': ['گلاس', 'شیشه', 'صفحه نمایش'],
  'ایسیو': ['دیاگ', 'عیب یابی خودرو', 'برنامه ریزی ecu'],
  'دیاگ': ['ایسیو', 'عیب یابی خودرو'],
};

/** نگاشت دوسویهٔ مترادف‌ها — یک‌بار در سطح ماژول ساخته می‌شود */
const SYN_LOOKUP: Map<string, string[]> = (() => {
  const m = new Map<string, string[]>();
  const add = (from: string, tos: string[]) => {
    const k = normalizeFa(from);
    if (!k) return;
    const arr = m.get(k) ?? [];
    for (const t of tos) {
      const nt = normalizeFa(t);
      if (nt && nt !== k && !arr.includes(nt)) arr.push(nt);
    }
    m.set(k, arr);
  };
  for (const [k, vs] of Object.entries(SYNONYMS)) {
    add(k, vs);
    for (const v of vs) add(v, [k, ...vs.filter((x) => x !== v)]);
  }
  return m;
})();

/** پیام ۳۳: واژه‌های عمومی — تطبیقِ فقط-عمومی باید زیر آستانه بماند وگرنه «نصب ویندوز»
 *  همهٔ ۴۰+ خدمتِ «نصب …» را برمی‌گرداند و «سلام» کل دستهٔ سلامت را. */
const GENERIC_WORDS: Set<string> = new Set(
  [
    'نصب', 'تعمیر', 'خدمات', 'سرویس', 'اجرا', 'راه', 'اندازی', 'کار', 'مشاوره',
    'منزل', 'محل', 'ساختمان', 'خودرو', 'حمل', 'خرید', 'فروش', 'در', 'برای', 'با',
    'تهران', 'دستگاه', 'انواع', 'هزینه', 'قیمت', 'برنامه',
    'سلام', 'درود', 'ok', 'hi', 'hello', 'لطفا', 'میخوام', 'می خواهم', 'دارد', 'می',
  ].map((w) => normalizeFa(w))
);

/** وزن واژهٔ عمومی — تطبیقِ فقط-عمومی: ۸۵×۰٫۴=۳۴ زیر آستانهٔ ۵۰ */
const GENERIC_WEIGHT = 0.4;

/** آستانهٔ نمایش نتیجه — تطبیق‌های فازی ضعیف (۴۰/۴۶) و فقط-عمومی (۳۴) حذف می‌شوند */
export const SEARCH_MIN_SCORE = 50;

/** سقف نتایج فهرست اصلی میز خدمات — بعد از آستانه، نتایج محدود و دقیق می‌مانند */
export const SEARCH_MAX_RESULTS = 36;

/** سند سبک برای امتیازدهی — خدمت/کالا/قطعه هر سه با همین قالب امتیاز می‌گیرند */
export interface SearchDoc {
  nameFa: string;
  nameEn?: string | null;
  descFa?: string | null;
  category?: string | null;
  subcategory?: string | null;
}

/** امتیاز تطبیق یک سند با پرس‌وجوی نرمال‌شده؛ ۰ = بی‌تطبیق.
 *  ترتیب وزن‌ها: عبارت دقیق نام‌فا ۱۰۰ > نام‌ان ۹۲ > دسته/زیردسته ۷۵ > توضیح ۶۰ >
 *  توکن عنوان‌محور ۷۲–۸۵ > مترادف ۴۵–۶۸ > فازی ≤۲ (۴۰–۵۲، زیر آستانه می‌ماند مگر دقیق).
 *  واژهٔ عمومی ×۰٫۴ — بهترین امتیازِ توکن‌ها ملاک است (نه جمع). */
export function scoreDoc(doc: SearchDoc, nq: string, tokens: string[]): number {
  if (!nq) return 0;
  const name = normalizeFa(doc.nameFa ?? '');
  const nameEn = normalizeFa(doc.nameEn ?? '');
  const cat = normalizeFa(doc.category ?? '');
  const sub = normalizeFa(doc.subcategory ?? '');
  const desc = normalizeFa(doc.descFa ?? '');

  // پیام ۳۳: اگر خودِ عبارت واژهٔ عمومی باشد («سلام»، «ok»، «قیمت» و...)، تطبیق‌های عبارتی هم
  // وزن عمومی می‌گیرند — وگرنه «سلام» کل دستهٔ سلامت را با substring می‌آورد و «ok» رزرو هتل را.
  const gq = GENERIC_WORDS.has(nq);
  const phraseW = (sc: number) => (gq ? Math.round(sc * GENERIC_WEIGHT) : sc);
  // ۱) عبارت دقیق در نام فارسی — بالاترین امتیاز
  if (name.includes(nq)) return phraseW(100);
  // ۲) عبارت در نام انگلیسی
  if (nameEn.includes(nq)) return phraseW(92);
  // ۳) عبارت کامل در دسته/زیردسته یا توضیح — توضیح فقط برای عبارت ≥۴ حرف (ضدنویز «تست»)
  if (cat.includes(nq) || sub.includes(nq)) return phraseW(75);
  if (nq.length >= 4 && desc.includes(nq)) return phraseW(60);

  let best = 0;
  for (const tk of tokens) {
    if (tk.length < 2) continue;
    let tsc = 0;
    // توکن در نام‌ها
    if (name.startsWith(tk)) tsc = Math.max(tsc, 85);
    else if (name.includes(` ${tk}`) || name.includes(`${tk} `)) tsc = Math.max(tsc, 78);
    else if (name.includes(tk)) tsc = Math.max(tsc, 72);
    if (nameEn.includes(tk)) tsc = Math.max(tsc, 80);
    if (cat.includes(tk) || sub.includes(tk)) tsc = Math.max(tsc, 65);
    if (desc.includes(tk)) tsc = Math.max(tsc, 46); // پیام ۳۳: توضیحِ تک‌واژه‌ای ۴۶ — زیر آستانه، ضدنویز
    // مترادف‌ها — هر دو جهت
    for (const sy of SYN_LOOKUP.get(tk) ?? []) {
      if (name.includes(sy)) tsc = Math.max(tsc, 68);
      else if (nameEn.includes(sy)) tsc = Math.max(tsc, 66);
      else if (cat.includes(sy) || sub.includes(sy)) tsc = Math.max(tsc, 58);
      else if (desc.includes(sy)) tsc = Math.max(tsc, 44);
    }
    // فازی سبک: توکن ≥۴ حرف با فاصلهٔ ≤۲ از کلمات نام/دسته
    if (tk.length >= 4) {
      const words = `${name} ${nameEn} ${cat} ${sub}`.split(' ');
      for (const w of words) {
        if (w.length < 3 || Math.abs(w.length - tk.length) > 2) continue;
        const d = levenshtein(tk, w, 2);
        if (d <= 2) tsc = Math.max(tsc, 52 - d * 6);
      }
    }
    const eff = GENERIC_WORDS.has(tk) ? Math.round(tsc * GENERIC_WEIGHT) : tsc;
    best = Math.max(best, eff);
  }
  // مترادف عبارتی — کل عبارت جستجو ممکن است کلید مترادف باشد («تخلیه چاه»، «اسباب کشی» و...)
  for (const sy of SYN_LOOKUP.get(nq) ?? []) {
    if (name.includes(sy)) best = Math.max(best, 68);
    else if (nameEn.includes(sy)) best = Math.max(best, 66);
    else if (cat.includes(sy) || sub.includes(sy)) best = Math.max(best, 58);
    else if (desc.includes(sy)) best = Math.max(best, 44);
  }
  return best;
}

/** آماده‌سازی پرس‌وجو: نرمال‌سازی + توکنیزه — ورودی واحد امتیازدهی */
export function prepareQuery(q: string): { nq: string; tokens: string[] } {
  const nq = normalizeFa(q);
  return { nq, tokens: nq.split(' ').filter(Boolean) };
}
