// صورتجلسه شماره ۲ AloShetab — بررسی اجراهای GitHub Actions — Persian RTL formal minutes
// Generated with docx-js per docx skill rules (minutes: no cover, no TOC, footer page number)
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, AlignmentType, HeadingLevel, WidthType,
  BorderStyle, ShadingType, VerticalAlign,
} = require("docx");
const fs = require("fs");

// ---------- palette (official minutes: black on white, one accent) ----------
const INK = "000000";
const GRAY = "5A6B7A";
const LINE = "9AA6B2";
const FILL = "EEF2F6"; // header row fill
const ACCENT = "33526B";

const FA_FONT = { ascii: "Vazirmatn", hAnsi: "Vazirmatn", cs: "Vazirmatn", eastAsia: "Vazirmatn" };
const MONO_FONT = { ascii: "DejaVu Sans Mono", hAnsi: "DejaVu Sans Mono", cs: "DejaVu Sans Mono" };
const RLM = "\u200F"; // right-to-left mark

// ---------- run/paragraph helpers ----------
function fa(text, o = {}) {
  return new TextRun({ text, rightToLeft: true, font: FA_FONT, size: o.size ?? 24, bold: o.bold ?? false, color: o.color ?? INK });
}
function en(text, o = {}) {
  return new TextRun({ text, rightToLeft: false, font: FA_FONT, size: o.size ?? 22, bold: o.bold ?? false, color: o.color ?? GRAY });
}
function mono(text, o = {}) {
  return new TextRun({ text, rightToLeft: false, font: MONO_FONT, size: o.size ?? 18, bold: o.bold ?? false, color: o.color ?? GRAY });
}
function p(children, o = {}) {
  return new Paragraph({
    bidirectional: true,
    alignment: o.align ?? AlignmentType.JUSTIFIED,
    spacing: { line: o.line ?? 312, before: o.before ?? 0, after: o.after ?? 140, lineRule: "atLeast" },
    keepNext: o.keepNext ?? false,
    children: Array.isArray(children) ? children : [children],
  });
}
// heading with explicit start alignment (RTL start = right side)
function h1(text, o = {}) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    bidirectional: true,
    alignment: AlignmentType.START,
    spacing: { before: o.before ?? 340, after: 160, line: 340, lineRule: "atLeast" },
    keepNext: true,
    children: [fa(text, { size: 30, bold: true, color: ACCENT })],
  });
}
// numbered item (manual numbering — no Word list numbering)
function item(num, runs, o = {}) {
  return p([fa(`${num}ـ ` , { bold: true, color: ACCENT }), ...(Array.isArray(runs) ? runs : [runs])], o);
}
// LTR mono log-quote block (bordered feel via shading paragraph)
function logBlock(lines) {
  return lines.map((t, i) => new Paragraph({
    bidirectional: false,
    alignment: AlignmentType.CENTER,
    shading: { type: ShadingType.CLEAR, fill: "F4F6F8" },
    spacing: { line: 260, lineRule: "atLeast", before: i === 0 ? 60 : 0, after: i === lines.length - 1 ? 140 : 0 },
    children: [mono(t)],
  }));
}

// ---------- table helpers ----------
const CELL_MARGIN = { top: 70, bottom: 70, left: 120, right: 120 };
const TBL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: LINE },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE },
  left: { style: BorderStyle.SINGLE, size: 2, color: LINE },
  right: { style: BorderStyle.SINGLE, size: 2, color: LINE },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: "C9D2DB" },
  insideVertical: { style: BorderStyle.SINGLE, size: 2, color: "C9D2DB" },
};
function cellPara(runs, o = {}) {
  return new Paragraph({
    bidirectional: true,
    alignment: o.align ?? AlignmentType.START,
    keepNext: o.keep ?? false,
    spacing: { line: o.line ?? 276, after: 0, lineRule: "atLeast" },
    children: Array.isArray(runs) ? runs : [runs],
  });
}
function cell(runs, o = {}) {
  return new TableCell({
    children: [cellPara(runs, o)],
    // keep is passed through cellPara (keepNext) to hold table blocks together
    margins: CELL_MARGIN,
    width: { size: o.w, type: WidthType.PERCENTAGE },
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill } : undefined,
    verticalAlign: VerticalAlign.CENTER,
  });
}
function headCell(text, w, o = {}) {
  return cell(fa(text, { bold: true, size: 22, color: INK }), { w, fill: o.fill ?? FILL, align: AlignmentType.CENTER });
}
function table(rows, o = {}) {
  return new Table({
    visuallyRightToLeft: true,
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: TBL_BORDERS,
    rows,
  });
}
function row(cells, o = {}) {
  return new TableRow({ cantSplit: true, tableHeader: o.header ?? false, children: cells });
}
function tableTitle(text) {
  return p([fa(text, { bold: true, size: 22, color: GRAY })], { align: AlignmentType.START, after: 80, keepNext: true });
}
// status chip colors
const GREEN = "2F7D4F";
const RED = "B3372F";

// =====================================================================
// سرصفحه و مشخصات جلسه
// =====================================================================
const children = [];

children.push(p([fa("سامانهٔ الو شتاب", { size: 26, bold: true, color: GRAY })], { align: AlignmentType.CENTER, after: 60, line: 380 }));
children.push(new Paragraph({
  bidirectional: true, alignment: AlignmentType.CENTER,
  spacing: { line: 560, lineRule: "atLeast", after: 60 },
  children: [fa("صورتجلسهٔ شمارهٔ ۲ — پیگیری استقرار", { size: 40, bold: true })],
}));
children.push(new Paragraph({
  bidirectional: true, alignment: AlignmentType.CENTER,
  spacing: { line: 460, lineRule: "atLeast", after: 120 },
  children: [fa("بررسی اجراهای GitHub Actions از خود گیت‌هاب و رفع خطاهای deploy-neon", { size: 28, bold: true, color: ACCENT })],
}));
children.push(new Paragraph({
  bidirectional: true, alignment: AlignmentType.CENTER,
  spacing: { after: 200 },
  children: [en("AloShetab — GitHub Actions Follow-up Minutes (No. 2)", { size: 20, color: GRAY })],
}));

const infoRows = [
  ["شماره و نسخهٔ سند", "صورتجلسهٔ شمارهٔ ۲ — نسخهٔ ۲٫۰ (دنبالهٔ صورتجلسهٔ بازنگری مورخ ۳۰ آبان ۱۴۰۵)"],
  ["تاریخ جلسه", "شنبه ۳۰ آبان ۱۴۰۵ (۲۱ نوامبر ۲۰۲۶) — بر پایهٔ مُهر زمانی رسمی اجراهای گیت‌هاب"],
  ["نوع و محل برگزاری", "جلسهٔ پیگیری از راه دور — پایش تب Actions مخزن ParsaAbesta/AloShetab"],
  ["شرکت‌کنندگان", "کارفرما/مالک پروژه (حساب گیت‌هاب: parsaabesta) — تیم فنی الو شتاب (تولیدکنندهٔ سیستم)"],
  ["مسئول جلسه", "کارفرما/مالک پروژه"],
  ["منشور صورتجلسه", "تیم فنی الو شتاب"],
  ["منبع داده‌های این سند", "لاگ‌های رسمی و فهرست اجراها در خود گیت‌هاب (اسکرین‌شات‌های مالک از اپ گیت‌هاب و Chrome)"],
  ["موضوع اصلی", "استخراج وضعیت اجراهای اخیر، تحلیل ریشه‌ای دو خطای deploy-neon و تعیین گام بعدی تا سبز شدن مسیر نئون"],
];
children.push(table(infoRows.map(([k, v]) => row([
  cell(fa(k, { bold: true, size: 22 }), { w: 24, fill: "F6F8FA" }),
  cell([fa(v, { size: 22 })], { w: 76 }),
])), {}));

// =====================================================================
// ۱. دستور جلسه
// =====================================================================
children.push(h1("۱. دستور جلسه"));
[
  "استخراج و ثبت وضعیت پنج اجرا/رویداد اخیر در تب Actions، مستقیماً از خود گیت‌هاب؛",
  "تحلیل ریشه‌ای خطای اجرای نخست deploy-neon (خطای ERESOLVE در مرحلهٔ Install prisma) و خطای اجرای دوم (رد شدن Push)؛",
  "تعیین تکلیف خطای Dependabot روی بستهٔ sharp و پیام «مخزن یافت نشد» در اپ موبایل گیت‌هاب؛",
  "نهایی‌سازی نسخهٔ ۳ فایل aloshetab-deploy-neon.yml با هر دو اصلاح و مصوبهٔ نحوهٔ اجرای بعدی.",
].forEach((t, i) => children.push(item(i + 1, fa(t))));

// =====================================================================
// ۲. وضعیت ثبت‌شده در گیت‌هاب
// =====================================================================
children.push(h1("۲. وضعیت ثبت‌شده در گیت‌هاب (استخراج از تب Actions)"));
children.push(p([
  fa("بر اساس فهرست اجراها و لاگ‌های رسمی گیت‌هاب، در بازهٔ جمعه ۲۹ آبان تا شب شنبه ۳۰ آبان ۱۴۰۵ پنج رویداد زیر در مخزن ثبت شده است. دو اجرای قرمزِ "),
  en("deploy-neon"),
  fa(" و خطای "),
  en("Dependabot"),
  fa(" موضوع اصلی بررسی این جلسه‌اند و دو اجرای سبزِ "),
  en("build-aloshetab"),
  fa(" نشان می‌دهد مسیر داکری کاملاً سالم است."),
]));
children.push(tableTitle("جدول ۱ — رویدادهای ثبت‌شده در تب Actions (از لاگ‌های رسمی گیت‌هاب)"));
const runRows = [
  ["۱", "کامیت «Add files via upload» — f1cd4ed", "جمعه ۲۹ آبان، ۲۰:۲۴", "build-aloshetab #4", "سبز — موفق", "۱ دقیقه و ۵۰ ثانیه", GREEN],
  ["۲", "deploy-neon — اجرای دستی #۱", "شنبه ۳۰ آبان، ۰۰:۴۴", "شکست در Install prisma", "قرمز — خطای ERESOLVE", "۲۵ ثانیه", RED],
  ["۳", "Dependabot — npm_and_yarn در / برای sharp — Update #1719604171", "شنبه ۳۰ آبان، ۰۰:۴۴", "شکست در updater", "قرمز — خطای زیرساخت", "۴۳ ثانیه", RED],
  ["۴", "deploy-neon — اجرای دوم (پس از آپلود نسخهٔ اصلاح‌شدهٔ اولیه)", "شنبه ۳۰ آبان، ۲۳:۵۹", "شکست در Commit and push", "قرمز — رد شدن Push", "کمتر از یک دقیقه", RED],
  ["۵", "build-aloshetab #5 — اجرای دستی مالک", "شنبه ۳۰ آبان، ≈۲۳:۵۸", "ساخت تصویر GHCR", "سبز — موفق", "۲ دقیقه و ۳ ثانیه", GREEN],
];
children.push(table([
  row([
    headCell("#", 6),
    headCell("رویداد / Workflow", 31),
    headCell("زمان (به وقت ایران)", 15),
    headCell("محل وقوع", 15),
    headCell("نتیجه", 21),
    headCell("مدت", 12),
  ], { header: true }),
  ...runRows.map(r => row([
    cell(fa(r[0], { size: 21 }), { w: 6, align: AlignmentType.CENTER }),
    cell([fa(r[1], { size: 20 })], { w: 31 }),
    cell(fa(r[2], { size: 20 }), { w: 15, align: AlignmentType.CENTER }),
    cell(fa(r[3], { size: 20 }), { w: 15 }),
    cell(fa(r[4], { bold: true, size: 20, color: r[6] }), { w: 21, align: AlignmentType.CENTER }),
    cell(fa(r[5], { size: 20 }), { w: 12, align: AlignmentType.CENTER }),
  ])),
]));
children.push(p([
  fa("نکتهٔ مهم از لاگ اجرای دوم: سه مرحلهٔ نخست "),
  en("(Checkout)"),
  fa(" یعنی بررسی بستهٔ انتشار و استخراج سورس به ریشهٔ ریپو، با موفقیت گذشت و کامیت "),
  en("0e74dc8"),
  fa(" با پیام ثابت ساخته شد "),
  en("(266 files changed, 45905 insertions)"),
  fa("؛ یعنی مسیر تا این نقطه سالم است و تنها گام «ارسال به گیت‌هاب» متوقف شده است."),
], { before: 120 }));

// =====================================================================
// ۳. تحلیل ریشه‌ای خطاها
// =====================================================================
children.push(h1("۳. تحلیل ریشه‌ای خطاها (بر مبنای لاگ رسمی)"));

children.push(item("الف", [
  fa("خطای ERESOLVE در مرحلهٔ Install prisma (اجرای نخست): "),
  fa("دستور نصب "),
  en("prisma@6.11.1"),
  fa(" با استراتژی سخت‌گیرانهٔ npm به تعارض دو درخواست نسخه برای "),
  en("nodemailer"),
  fa(" برخورد کرد: پروژهٔ ریشه "),
  en('nodemailer@"^10.5.0"'),
  fa(" را می‌خواهد اما "),
  en("next-auth@4.24.15"),
  fa(" آن را به‌عنوان وابستگی اختیاری هم‌ارز با "),
  en('nodemailer@"^7.0.7"'),
  fa(" درخواست می‌کند. خطوط کلیدی لاگ:"),
], { after: 40 }));
children.push(...logBlock([
  "npm error code ERESOLVE",
  'npm error Found: nodemailer@10.6.1  /  nodemailer@"^10.5.0" from the root project',
  'npm error peerOptional nodemailer@"^7.0.7" from next-auth@4.24.15',
  "npm error Fix the upstream dependency conflict, or retry",
  "npm error this command with --force or --legacy-peer-deps",
  "Error: Process completed with exit code 1.",
]));

children.push(item("ب", [
  fa("رد شدن Push در مرحلهٔ Commit and push (اجرای دوم): کامیت محلی ساخته شد، اما هنگام ارسال، شاخهٔ "),
  en("main"),
  fa(" روی مخزن از نسخهٔ موجود در اجرا جلوتر بود (تغییر هم‌زمان مخزن در حین اجرا)؛ بنابراین گیت برای جلوگیری از از دست رفتن کارها، ارسال غیرسریعی را رد کرد. خطوط کلیدی لاگ:"),
], { after: 40 }));
children.push(...logBlock([
  "[main 0e74dc8] AloShetab v5.0: source at repo root + Vercel config",
  "266 files changed, 45905 insertions(+)",
  "! [rejected]         main -> main  (fetch first)",
  "hint: Updates were rejected because the remote contains work that you do not",
  "Error: Process completed with exit code 1.",
]));

children.push(item("ج", [
  fa("خطای Dependabot روی sharp (رویداد ۳): خطا درون خود اجراکنندهٔ Dependabot رخ داده، نه در کد پروژه؛ متن لاگ صراحتاً از شکست اجرای کانتینر به‌روزرسان خبر می‌دهد:"),
], { after: 40 }));
children.push(...logBlock([
  "Failure running container …: Error: Command failed with exit code 1:",
  "$DEPENDABOT_HOME/dependabot-updater/bin/run update_files",
  "Error: Dependabot encountered an error performing the update",
]));
children.push(p([
  fa("این خطا به استقرار، داده‌ها یا Workflowهای پروژه هیچ آسیبی نمی‌زند و صرفاً یک «اجرای ناموفق بی‌خطر» در فهرست Actions است."),
], { after: 140 }));

children.push(item("د", [
  fa("پیام «مخزن یافت نشد» در اپ موبایل گیت‌هاب: اپ با مسیر "),
  en("ParsaAbesta/الو-شتاب"),
  fa(" نتوانست مخزن را باز کند، چون نام واقعی و فنی مخزن لاتین است. نشانی صحیح و همیشگی:"),
], { after: 40 }));
children.push(...logBlock([
  "Could not resolve to a Repository with the name 'ParsaAbesta/الو-شتاب'",
  "Correct address:  https://github.com/ParsaAbesta/AloShetab",
]));
children.push(p([
  fa("علت احتمالی، جست‌وجو یا کلیک روی نشانیِ ترجمه‌شده توسط مرورگر است؛ «الو-شتاب» نام نمایشی فارسی است و در نشانی‌ها هرگز به‌کار نمی‌رود."),
], { after: 140 }));

// =====================================================================
// ۴. اصلاحات نسخهٔ ۳
// =====================================================================
children.push(h1("۴. اصلاحات اعمال‌شده — نسخهٔ ۳ فایل aloshetab-deploy-neon.yml"));
children.push(p([
  fa("نسخهٔ ۳ فایل Workflow با هر دو اصلاح یک‌جا نهایی و با ابزار استاندارد اعتبارسنجی YAML تأیید شده است و اکنون در پوشهٔ تحویل آمادهٔ آپلود است. این نسخه هنوز روی گیت‌هاب آپلود و اجرا نشده است؛ طبق لاگ‌های موجود، سبز شدن مرحلهٔ Install prisma روی گیت‌هاب هنوز ثبت نشده و نخستین اجرایی که تا آن مرحله برسد، آزمون واقعی اصلاح نخست خواهد بود."),
]));
children.push(tableTitle("جدول ۲ — تغییرات نسخهٔ ۳ نسبت به نسخه‌های اجراشده، مبنای هر اصلاح و وضعیت"));
const fixRows = [
  ["Install prisma", "npm i --no-save --legacy-peer-deps prisma@6.11.1 @prisma/client@6.11.1", "خطای ERESOLVE اجرای نخست — الگوی پیشنهادی خود npm در همان لاگ", "اعتبارسنجی YAML: تأیید"],
  ["Commit and push", "افزودن git pull --rebase origin main پیش از git push", "خطای «fetch first» اجرای دوم — هم‌گام‌سازی پیش از ارسال بدون بازنویسی تاریخچه", "اعتبارسنجی YAML: تأیید"],
  ["Commit and push (پیام کامیت)", "پیام ثابت: AloShetab v5.0: source at repo root + Vercel config", "ثبت یکدست در تاریخچهٔ مخزن — در اجرای دوم عملاً ساخته شد (0e74dc8)", "در اجرای دوم تأیید شد"],
];
children.push(table([
  row([
    headCell("مرحلهٔ Workflow", 20),
    headCell("تغییر اعمال‌شده", 34),
    headCell("مبنای اصلاح", 30),
    headCell("وضعیت", 16),
  ], { header: true }),
  ...fixRows.map(r => row([
    cell([en(r[0], { size: 20, color: INK })], { w: 20 }),
    cell([mono(r[1], { size: 17, color: INK })], { w: 34 }),
    cell(fa(r[2], { size: 20 }), { w: 30 }),
    cell(fa(r[3], { bold: true, size: 20, color: ACCENT }), { w: 16, align: AlignmentType.CENTER }),
  ])),
]));
children.push(p([
  fa("انتخاب «rebase» به‌جای «force push» مصوب است: به این ترتیب هیچ کامیتِ مالک بازنویسی یا حذف نمی‌شود و صرفاً کامیت جدید روی آخرین وضعیت مخزن سوار می‌شود."),
], { before: 120 }));

// =====================================================================
// ۵. مصوبات جلسه
// =====================================================================
children.push(h1("۵. مصوبات جلسه"));
[
  "فایل aloshetab-deploy-neon.yml موجود در مسیر .github/workflows ریپو با نسخهٔ ۳ (پیوست همین صورتجلسه) جایگزین شود؛ نام فایل دقیقاً همان قبلی می‌ماند.",
  "پس از جایگزینی، deploy-neon فقط یک‌بار و بدون هیچ اجرا یا آپلود هم‌زمان دیگری اجرا شود و تا سبز یا قرمز شدن کامل، منتظر بمانیم؛ ریشهٔ خطای اجرای دوم همین هم‌زمانی بود.",
  "خطای Dependabot روی sharp «مسکوت» تلقی می‌شود و مانع ادامهٔ کار نیست؛ در صورت تکرار مزاحم، نسخه‌به‌روزرسانی‌های Dependabot از مسیر Settings → Security → Code security and analysis خاموش شود.",
  "نشانی رسمی مخزن در تمام اسناد و پیوندها فقط github.com/ParsaAbesta/AloShetab است؛ نام نمایشی «الو-شتاب» صرفاً توصیفی است و در نشانی‌ها به‌کار نمی‌رود.",
  "به‌محض سبز شدن deploy-neon، خروجی مطابق جدول ۲ صورتجلسهٔ شمارهٔ ۱ کنترل شود (سورس در ریشهٔ ریپو، ۳۴ جدول، ۱٬۹۸۰ ردیف و VERSION = v5.0-IR) و سپس گام بعدی نقشهٔ راه (Cloudflare) طبق راهنمای تحویل‌شده ادامه یابد.",
].forEach((t, i) => children.push(item(i + 1, fa(t))));

// =====================================================================
// ۶. برنامهٔ اجرایی گام‌به‌گام
// =====================================================================
children.push(h1("۶. برنامهٔ اجرایی گام‌به‌گام تا سبز شدن (برای اجرا روی موبایل)"));
children.push(p([
  fa("همهٔ گام‌های زیر با گوشی اندروید و Chrome انجام‌پذیر است و به ترتیب اجرا شود؛ در هر گام، «نتیجهٔ مورد انتظار» معیار توقف یا ادامه است."),
]));
children.push(tableTitle("جدول ۳ — گام‌های اجرا به ترتیب، با معیار کنترل هر گام"));
const stepRows = [
  ["۱", "دانلود فایل aloshetab-deploy-neon.yml (نسخهٔ ۳) از پوشهٔ تحویل این صورتجلسه", "فایل دانلود می‌شود؛ YAML آن از پیش اعتبارسنجی شده است"],
  ["۲", "در Chrome: بازکردن github.com/ParsaAbesta/AloShetab → پوشهٔ .github/workflows → Add file ▸ Upload files → انتخاب همان فایل با همان نام → Commit changes", "پیام موفقیت کامیت؛ نام فایل قبلی جایگزین می‌شود"],
  ["۳", "تب Actions ▸ deploy-neon ▸ Run workflow ▸ Branch: main ▸ تنها یک‌بار تأیید", "اجرای تازه در بالای فهرست ظاهر می‌شود"],
  ["۴", "پایش اجرا تا پایان (حدود ۳ تا ۵ دقیقه) و خودداری از زدن دوبارهٔ دکمه", "هر ۱۱ مرحله سبز شود؛ اگر قرمز شد، اسکرین‌شات فقط همان مرحله برای تیم فنی"],
  ["۵", "کنترل خروجی: ریشهٔ ریپو باید پوشه‌های src/ و prisma/ و فایل package.json را نشان دهد", "مطابق جدول ۲ صورتجلسهٔ شمارهٔ ۱؛ سپس ادامهٔ مسیر طبق راهنمای استقرار Cloudflare"],
];
children.push(table([
  row([
    headCell("گام", 8),
    headCell("اقدام", 52),
    headCell("نتیجهٔ مورد انتظار / معیار کنترل", 40),
  ], { header: true }),
  ...stepRows.map(r => row([
    cell(fa(r[0], { size: 21 }), { w: 8, align: AlignmentType.CENTER }),
    cell(fa(r[1], { size: 21 }), { w: 52 }),
    cell(fa(r[2], { size: 20, color: GRAY }), { w: 40 }),
  ])),
]));

// =====================================================================
// ۷. ریسک‌ها و یادداشت‌ها
// =====================================================================
children.push(h1("۷. ریسک‌ها و یادداشت‌ها"));
[
  "قاعدهٔ «یک اجرا در لحظه»: در حین اجرای هر Workflow، هیچ آپلود فایل یا اجرای دیگری در مخزن انجام نشود؛ خلاف آن، تکرار خطای «fetch first» خواهد بود.",
  "ابزار «Re-run failed jobs» از فهرست سه‌نقطهٔ اجرای قرمز، راه جایگزین امن برای تلاش مجدد همان اجراست و شمارهٔ اجرای تازه‌ای نمی‌سازد.",
  "استفاده از force push در هیچ مرحله‌ای مجاز نیست؛ اصلاح مبتنی بر rebase است تا تاریخچهٔ مخزن و کامیت‌های مالک محفوظ بماند.",
  "خطاهای قرمز Dependabot در فهرست Actions با اجراهای دستی تداخلی ندارند و نباید به‌اشتباه مبنای توقف کار قرار گیرند.",
  "محرمانگی: رشتهٔ اتصال نئون فقط به‌صورت Secret با نام DATABASE_URL در گیت‌هاب نگهداری می‌شود و مطابق مصوبات قبلی در هیچ فایل، چت یا سندی ثبت نمی‌گردد.",
].forEach((t, i) => children.push(item(i + 1, fa(t))));

// =====================================================================
// ۸. امضاها
// =====================================================================
children.push(h1("۸. امضای شرکت‌کنندگان"));
const signRows = [
  ["کارفرما / مالک پروژه", "parsaabesta"],
  ["مسئول فنی جلسه", "تیم فنی الو شتاب"],
  ["منشور صورتجلسه", "تیم فنی الو شتاب"],
];
children.push(table([
  row([
    headCell("نقش", 30),
    headCell("نام و نام خانوادگی", 30),
    headCell("امضا", 22),
    headCell("تاریخ", 18),
  ], { header: true }),
  ...signRows.map((r, i) => row([
    cell(fa(r[0], { bold: true, size: 21 }), { w: 30, keep: i < signRows.length - 1 }),
    cell(fa("………………………………", { size: 21 }), { w: 30, keep: i < signRows.length - 1 }),
    cell(fa("                 ", { size: 21 }), { w: 22, keep: i < signRows.length - 1 }),
    cell(fa("        /        /        ", { size: 21 }), { w: 18, keep: i < signRows.length - 1 }),
  ])),
], {}));
children.push(p([fa("پایان صورتجلسه — نسخهٔ ۲٫۰", { size: 20, color: GRAY })], { align: AlignmentType.CENTER, before: 240 }));

// =====================================================================
// document assembly
// =====================================================================
const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: FA_FONT, size: 24, color: INK },
        paragraph: { spacing: { line: 312 } },
      },
      heading1: {
        run: { font: FA_FONT, size: 30, bold: true, color: ACCENT },
        paragraph: { spacing: { before: 340, after: 160, line: 340 } },
      },
    },
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
      },
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: "\u2014 ", size: 20, font: FA_FONT }),
            new TextRun({ children: [PageNumber.CURRENT], size: 20, font: FA_FONT }),
            new TextRun({ text: " \u2014", size: 20, font: FA_FONT }),
          ],
        })],
      }),
    },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  const out = "/home/z/my-project/download/صورتجلسه-شماره-۲-AloShetab-Actions.docx";
  fs.writeFileSync(out, buf);
  console.log("WROTE", out, buf.length, "bytes");
});
