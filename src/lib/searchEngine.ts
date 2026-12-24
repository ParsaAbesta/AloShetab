// ─── پیام ۳۵ (۱۴۰۵/۱۰/۰۴): بازطراحی امتیازدهی جستجو بر اساس اولویت‌بندی صریح مالک ───
// دستور مالک: جستجوی «تعمیر کامپیوتر» باید دقیقاً به همین ترتیب رتبه‌بندی کند:
//   اولویت ۱) عبارت کامل «تعمیر کامپیوتر»  ۲) واژهٔ ممتاز «کامپیوتر»  ۳) واژهٔ عمومی «تعمیر»
//   ۴) موارد دیگر — و همیشه نزدیک‌ترین گزینه‌ها اول نمایش داده شوند (بدون پرت‌شدن از جستجو).
// معماری رتبه‌بندی پله‌ای (هر پله بالاتر از پلهٔ بعدی است):
//   P1  عبارت کامل در نام‌فا ۱۰۰–۱۰۴ | نام‌ان ۹۲ | دسته/زیردسته ۷۸
//   P2  واژهٔ ممتاز در نام ۷۰–۸۴ (+پاداش چندواژه‌ای تا +۱۲) | دسته/زیردسته ۶۲
//   P3  مترادف واژهٔ ممتاز در نام ۵۸ (+۴) ← «تعمیر لپ‌تاپ» برای «تعمیر کامپیوتر»
//   P4  فقط واژهٔ عمومی («تعمیر») در نام ۵۰–۵۶ — کپ‌شده تا زیر P2/P3 بماند (سقف ۱۲ نتیجه)
//   P5  توضیح ۴۴ و فازی ≤۱ ویرایش ۵۰ — زیر آستانه مگر با پاداش عبور کنند
// قواعد ضدنویز پیام ۳۳ حفظ شده: پرس‌وجوی کل‌جunk («سلام»، «ok») و چندواژهٔ کل‌عمومی
// («در تهران») با ×۰٫۴ زیر آستانه می‌ماند؛ مترادفِ نامناسب «سیستم» از کامپیوتر حذف شد
// (منبع نویز «آموزش تفکر سیستمی»، «اجرای سیستم ایمنی گاز»، «سیستم آبیاری» و...).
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
 *  پیام ۳۵: «سیستم» از مترادف‌های کامپیوتر حذف شد — با آزمون زنده ثابت شد منبع نویز است
 *  («آموزش تفکر سیستمی»، «اجرای سیستم ایمنی گاز»، «سیستم آبیاری» برای «تعمیر کامپیوتر»). */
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
  // ── پیام ۳۳ — جستجوهای محاوره‌ای واقعی که قبلاً گم می‌شدند ──
  'اتوبار': ['باربری', 'اسباب کشی', 'حمل بار', 'نیسان', 'حمل اثاثیه'],
  'باربری': ['اتوبار', 'حمل بار', 'اسباب کشی', 'نیسان'],
  'اثاثیه': ['اسباب کشی', 'حمل بار', 'باربری', 'اتوبار', 'نیسان'],
  'اسباب کشی': ['باربری', 'اتوبار', 'حمل بار', 'نیسان'],
  'بارکدخوان': ['بارکد', 'بارکدزن', 'فروشگاهی'],
  'بارکدزن': ['بارکد', 'بارکدخوان', 'فروشگاهی'],
  'تخلیه': ['فاضلاب', 'چاه', 'لوله بازکنی', 'لوله کشی'],
  'چاه': ['فاضلاب', 'تخلیه', 'لوله بازکنی'],
  'تخلیه چاه': ['فاضلاب', 'لوله بازکنی', 'لوله کشی'],
  // پیام ۳۵: مترادف‌های کامپیوتر بدون «سیستم» + سخت‌افزارهای نزدیک
  'کامپیوتر': ['رایانه', 'لپ تاپ', 'لپتاپ', 'مادربرد', 'کیس', 'نوت بوک'],
  'لپ تاپ': ['لپتاپ', 'کامپیوتر', 'رایانه', 'نوت بوک'],
  'لپتاپ': ['لپ تاپ', 'کامپیوتر', 'رایانه', 'نوت بوک'],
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

/** پیام ۳۵: واژه‌های متوقف‌کننده (junk) — هیچ‌وقت امتیاز نمی‌گیرند («سلام»، حروف اضافه، ضمیر و...)
 *  حتی به‌صورت تنها یا در ترکیب، فقط تطبیق عبارتیِ کامل (که خودش ×۰٫۴ می‌شود) معنا دارند. */
const JUNK_WORDS: Set<string> = new Set(
  [
    'در', 'برای', 'با', 'و', 'تا', 'به', 'از', 'که', 'این', 'آن', 'است', 'هست', 'را', 'رو',
    'هر', 'هم', 'یک', 'یکی', 'سلام', 'درود', 'ok', 'hi', 'hello', 'لطفا', 'میخوام', 'می خواهم', 'دارد', 'می',
  ].map((w) => normalizeFa(w))
);

/** پیام ۳۵: واژه‌های عمومیِ معنادار — فعل‌های کاری که در نام تقریباً همهٔ خدمات می‌آیند.
 *  در پرس‌وجوی مختلط (مثل «تعمیر کامپیوتر») تطبیقِ فقط-عمومی پلهٔ ۳ را می‌سازد:
 *  کپ‌شده روی ۵۰–۵۶ تا زیر واژهٔ ممتاز (P2) و مترادف (P3) بماند اما بالای آستانهٔ ۵۰ دیده شود.
 *  در پرس‌وجوی کل-عمومی چندواژه‌ای («در تهران») با ×۰٫۴ زیر آستانه حذف می‌شود (قاعدهٔ پیام ۳۳). */
const COMMON_WORDS: Set<string> = new Set(
  [
    'نصب', 'تعمیر', 'خدمات', 'سرویس', 'اجرا', 'راه', 'اندازی', 'کار', 'مشاوره',
    'منزل', 'محل', 'ساختمان', 'خودرو', 'حمل', 'خرید', 'فروش', 'تهران', 'دستگاه',
    'انواع', 'هزینه', 'قیمت', 'برنامه', 'نگهداری', 'بازدید',
  ].map((w) => normalizeFa(w))
);

/** وزن کپ واژهٔ عمومی در پرس‌وجوی مختلط — بالای آستانهٔ ۵۰ (پلهٔ ۳ مالک: «الویت سوم با تعمیر») */
const COMMON_CAP_NAME = 56;
const COMMON_CAP_CAT = 52;

/** وزن مترادفِ واژهٔ ممتاز در نام — بین واژهٔ ممتاز (P2 ≥۶۲) و واژهٔ عمومی (P4 ≤۵۶) */
const SYN_NAME_SCORE = 58;

/** آستانهٔ نمایش نتیجه — تطبیق‌های ضعیف حذف می‌شوند */
export const SEARCH_MIN_SCORE = 50;

/** سقف نتایج فهرست اصلی میز خدمات */
export const SEARCH_MAX_RESULTS = 36;

/** سقف نتایج «فقط واژهٔ عمومی» (پلهٔ ۳) — دنبالهٔ فهرست را پرنویز نمی‌کند */
export const COMMON_ONLY_MAX = 12;

/** سند سبک برای امتیازدهی — خدمت/کالا/قطعه هر سه با همین قالب امتیاز می‌گیرند.
 *  _n — فیلدهای نرمال‌شدهٔ از پیش‌محاسبه (پیام ۳۵): یک‌بار به ازای کل فهرست نرمال می‌شود،
 *  نه به ازای هر پرس‌وجو — در Worker با سقف CPU حیاتی است و در کلاینت سرعت تایپ را چندبرابر می‌کند. */
export interface SearchDoc {
  nameFa: string;
  nameEn?: string | null;
  descFa?: string | null;
  category?: string | null;
  subcategory?: string | null;
  _n?: { name: string; nameEn: string; cat: string; sub: string; desc: string };
}

/** نرمال‌سازی یک‌بارهٔ فیلدهای سند برای استفادهٔ مکرر در جستجو (کش فهرست) */
export function preNormDoc<T extends SearchDoc>(doc: T): T {
  doc._n = {
    name: normalizeFa(doc.nameFa ?? ''),
    nameEn: normalizeFa(doc.nameEn ?? ''),
    cat: normalizeFa(doc.category ?? ''),
    sub: normalizeFa(doc.subcategory ?? ''),
    desc: normalizeFa(doc.descFa ?? ''),
  };
  return doc;
}

/** تطبیق واژهٔ کامل دوطرفه — برای مترادف‌ها و تطبیق میانهٔ نام، تا «کیس» در «اسکیس» یا
 *  «آبی» در «آبیاری» مثبت کاذب نسازد (پیام ۳۵). فقط واژهٔ مستقل یا آغاز/پایان واژهٔ مستقل. */
function containsWord(hay: string, needle: string): boolean {
  if (!hay || !needle) return false;
  return hay === needle || hay.startsWith(`${needle} `) || hay.includes(` ${needle} `) || hay.endsWith(` ${needle}`);
}

/** طبقهٔ توکن پرس‌وجو — ممتاز / عمومی / متوقف‌کننده */
type TokenClass = 'distinctive' | 'common' | 'junk';
function tokenClass(tk: string): TokenClass {
  if (JUNK_WORDS.has(tk)) return 'junk';
  if (COMMON_WORDS.has(tk)) return 'common';
  return 'distinctive';
}

/** امتیازدهی تک‌سند — پلهٔ هر تطبیق طبق معماری پیام ۳۵.
 *  پاداش چندواژه‌ای: هر واژهٔ ممتازِ اضافی در نام +۴ و هر مترادفِ ممتاز در نام +۴ (سقف +۱۲). */
export function scoreDoc(doc: SearchDoc, nq: string, tokens: string[]): number {
  if (!nq) return 0;
  const name = doc._n?.name ?? normalizeFa(doc.nameFa ?? '');
  const nameEn = doc._n?.nameEn ?? normalizeFa(doc.nameEn ?? '');
  const cat = doc._n?.cat ?? normalizeFa(doc.category ?? '');
  const sub = doc._n?.sub ?? normalizeFa(doc.subcategory ?? '');
  const desc = doc._n?.desc ?? normalizeFa(doc.descFa ?? '');

  const classes = tokens.map((t) => ({ tk: t, cl: tokenClass(t) }));
  const hasDistinctive = classes.some((c) => c.cl === 'distinctive');
  const hasJunkOnly = classes.length === 0 || classes.every((c) => c.cl === 'junk');
  const allGeneric = classes.every((c) => c.cl !== 'distinctive'); // عمومی+junk
  const isJunkQuery = hasJunkOnly; // «سلام»، «در تهران» (در=junk، تهران=عمومی؟ نه — عمومی نیست)
  // توجه: «در تهران» → در=junk + تهران=common → allGeneric=true ولی junk-only=false.
  // قاعدهٔ پیام ۳۳: پرس‌وجوی کل-عمومیِ چندواژه‌ای توکن‌سطحش ×۰٫۴ می‌شود.
  const demoteTokens = isJunkQuery ? 0.4 : allGeneric && classes.length > 1 ? 0.4 : 1;

  // ── پلهٔ عبارت کامل ──
  // پرس‌وجوی تک‌واژهٔ عمومی ≥۴ حرف («تعمیر»، «نصب») عادی است — بدون کاهش.
  const singleCommonQuery = classes.length === 1 && classes[0].cl === 'common' && nq.length >= 4;
  const phraseW = (sc: number) => {
    if (isJunkQuery) return Math.round(sc * 0.4);
    if (allGeneric && classes.length > 1) return sc; // عبارت کامل، عبارت کامل است («خدمات منزل»)
    return sc;
  };
  // ۱) عبارت دقیق در نام فارسی — بالاترین امتیاز؛ برابری کامل نام > شروع‌شدن > شامل‌شدن
  // پیام ۳۵: عبارت تک‌واژه‌ای کوتاه (≤۴ حرف) مرزواژه‌ای می‌شود تا «کیس» در «اسکیس» نیفتد
  const shortSolo = !nq.includes(' ') && nq.length <= 4;
  if (name) {
    if (name === nq) return phraseW(104);
    if (name.startsWith(nq)) return phraseW(102);
    if (shortSolo ? containsWord(name, nq) : name.includes(nq)) return phraseW(100);
  }
  // ۲) عبارت در نام انگلیسی
  if (nameEn && nameEn.includes(nq)) return phraseW(92);
  // ۳) عبارت کامل در دسته/زیردسته
  if ((cat && cat.includes(nq)) || (sub && sub.includes(nq))) return phraseW(78);

  // ── پلهٔ توکنی ──
  let best = 0;
  let distinctNameHits = 0;
  let synNameHits = 0;
  for (const { tk, cl } of classes) {
    if (tk.length < 2) continue;
    let tsc = 0;
    if (tk.length >= 3 && name.startsWith(tk)) tsc = Math.max(tsc, 84);
    else if (containsWord(name, tk)) tsc = Math.max(tsc, 78);
    else if (tk.length >= 5 && name.includes(tk)) tsc = Math.max(tsc, 70); // فرورفته در واژهٔ بلند (مورفولوژی) — امتیاز کمتر
    if (nameEn.includes(tk)) tsc = Math.max(tsc, 74);
    if (cat.includes(tk) || sub.includes(tk)) tsc = Math.max(tsc, 62);
    if (desc.includes(tk)) tsc = Math.max(tsc, 44); // توضیح — زیر آستانه، ضدنویز (پیام ۳۳)
    // مترادف‌ها — هر دو جهت، مرزواژه‌ای (پیام ۳۵: ضد «اسکیس/کیس» و «آبیاری/آبی»)
    let synInName = false;
    for (const sy of SYN_LOOKUP.get(tk) ?? []) {
      if (containsWord(name, sy)) {
        tsc = Math.max(tsc, SYN_NAME_SCORE);
        synInName = true;
      } else if (containsWord(nameEn, sy)) {
        tsc = Math.max(tsc, 56);
      } else if (containsWord(cat, sy) || containsWord(sub, sy)) {
        tsc = Math.max(tsc, 50);
      } else if (desc.includes(sy)) {
        tsc = Math.max(tsc, 40);
      }
    }
    // فازی سبک: فقط واژهٔ ممتاز ≥۴ حرف با فاصلهٔ ≤۱ از کلمات نام/دسته (غلط تایپی)
    if (cl === 'distinctive' && tk.length >= 4) {
      const words = `${name} ${nameEn} ${cat} ${sub}`.split(' ');
      for (const w of words) {
        if (w.length < 3 || Math.abs(w.length - tk.length) > 1) continue;
        const d = levenshtein(tk, w, 1);
        if (d <= 1) tsc = Math.max(tsc, 50);
      }
    }
    // کپ طبقهٔ واژه: عمومی — تطبیق نام ≤۵۶ و تطبیق دسته ≤۵۲؛ متوقف‌کننده = صفر؛ ممتاز = کامل
    if (cl === 'junk') tsc = 0;
    else if (cl === 'common') {
      if (tsc >= 70) tsc = COMMON_CAP_NAME; // تطبیق نام (۷۰–۸۴)
      else if (tsc >= 62) tsc = COMMON_CAP_CAT; // تطبیق دسته/زیردسته (۶۲)
      else tsc = Math.min(tsc, COMMON_CAP_NAME);
    }
    if (tsc >= 50 || (cl === 'common' && tsc >= COMMON_CAP_CAT && singleCommonQuery)) {
      best = Math.max(best, tsc);
    }
    // شمارندهٔ پاداش چندواژه‌ای
    if (cl === 'distinctive') {
      if ((tk.length >= 3 && name.startsWith(tk)) || containsWord(name, tk) || (tk.length >= 5 && name.includes(tk))) distinctNameHits += 1;
      if (synInName) synNameHits += 1;
    }
  }
  // پاداش چندواژه‌ای — نزدیک‌ترین ترکیب‌ها بالا می‌روند («تعمیر لپ‌تاپ» برای «تعمیر کامپیوتر»)
  const bonus = Math.min(12, Math.max(0, distinctNameHits - 1) * 4 + synNameHits * 4);
  let sc = best > 0 ? best + bonus : 0;
  if (demoteTokens < 1) sc = Math.round(sc * demoteTokens);
  // پرس‌وجوی تک‌عمومی کوتاه («کار»، «راه») — زیر آستانه بماند (ضدنویز)
  if (classes.length === 1 && classes[0].cl === 'common' && nq.length < 4) sc = Math.min(sc, 46);
  return sc;
}

/** رتبه‌بندی کامل یک فهرست اسناد — مسیر واحد Catalog و /api/search (پیام ۳۵):
 *  امتیاز ≥ آستانه → تفکیک پله‌ها → «فقط-عمومی» حداکثر ۱۲ → مرتب نزولی → سقف ۳۶.
 *  تضمین می‌کند پلهٔ ۳ مالک (واژهٔ عمومی) دیده شود ولی فهرست را شلوغ نکند. */
export function rankDocs<T extends SearchDoc & { key: string }>(
  docs: T[],
  q: string,
  maxResults = SEARCH_MAX_RESULTS
): T[] {
  const { nq, tokens } = prepareQuery(q);
  if (!nq) return docs.slice(0, maxResults);
  const scored = docs
    .map((d) => ({ d, sc: scoreDoc(d, nq, tokens) }))
    .filter((x) => x.sc >= SEARCH_MIN_SCORE);
  // تشخیص «فقط-عمومی»: پرس‌وجوی مختلط و سند بدون هیچ تطبیق ممتاز/مترادف‌ممتاز
  const hasDistinctive = tokens.some((t) => tokenClass(t) === 'distinctive');
  const main: { d: T; sc: number }[] = [];
  const commonOnly: { d: T; sc: number }[] = [];
  if (hasDistinctive) {
    for (const x of scored) {
      const name = x.d._n?.name ?? normalizeFa(x.d.nameFa ?? '');
      const nameEn = x.d._n?.nameEn ?? normalizeFa(x.d.nameEn ?? '');
      const cat = x.d._n?.cat ?? normalizeFa(x.d.category ?? '');
      const sub = x.d._n?.sub ?? normalizeFa(x.d.subcategory ?? '');
      let distinctiveHit = false;
      for (const tk of tokens) {
        if (tokenClass(tk) !== 'distinctive') continue;
        if (
          containsWord(name, tk) || containsWord(nameEn, tk) || containsWord(cat, tk) || containsWord(sub, tk) ||
          (SYN_LOOKUP.get(tk) ?? []).some((sy) => containsWord(name, sy) || containsWord(nameEn, sy) || containsWord(cat, sy) || containsWord(sub, sy))
        ) {
          distinctiveHit = true;
          break;
        }
      }
      if (distinctiveHit) main.push(x);
      else commonOnly.push(x);
    }
  } else {
    main.push(...scored);
  }
  commonOnly.sort((a, b) => b.sc - a.sc);
  const commonSliced = commonOnly.slice(0, COMMON_ONLY_MAX).map((x) => x.d);
  const mainSorted = main.sort((a, b) => b.sc - a.sc).map((x) => x.d);
  return [...mainSorted, ...commonSliced].slice(0, maxResults);
}

/** آماده‌سازی پرس‌وجو: نرمال‌سازی + توکنیزه — ورودی واحد امتیازدهی */
export function prepareQuery(q: string): { nq: string; tokens: string[] } {
  const nq = normalizeFa(q);
  return { nq, tokens: nq.split(' ').filter(Boolean) };
}
