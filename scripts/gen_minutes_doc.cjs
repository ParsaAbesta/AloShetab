// صورتجلسه AloShetab — GitHub & Neon — Persian RTL formal minutes
// Generated with docx-js per docx skill rules (no cover, no TOC, footer page number)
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
const RLM = "\u200F"; // right-to-left mark

// ---------- run/paragraph helpers ----------
function fa(text, o = {}) {
  return new TextRun({ text, rightToLeft: true, font: FA_FONT, size: o.size ?? 24, bold: o.bold ?? false, color: o.color ?? INK });
}
function en(text, o = {}) {
  return new TextRun({ text, rightToLeft: false, font: FA_FONT, size: o.size ?? 22, bold: o.bold ?? false, color: o.color ?? GRAY });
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
function dotline(n = 40) { return "…".repeat(n); }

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
    spacing: { line: o.line ?? 276, after: 0, lineRule: "atLeast" },
    children: Array.isArray(runs) ? runs : [runs],
  });
}
function cell(runs, o = {}) {
  return new TableCell({
    children: [cellPara(runs, o)],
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

// =====================================================================
// 1) سرصفحه و مشخصات جلسه
// =====================================================================
const children = [];

children.push(p([fa("سامانهٔ الو شتاب", { size: 26, bold: true, color: GRAY })], { align: AlignmentType.CENTER, after: 60, line: 380 }));
children.push(new Paragraph({
  bidirectional: true, alignment: AlignmentType.CENTER,
  spacing: { line: 560, lineRule: "atLeast", after: 60 },
  children: [fa("صورتجلسهٔ جلسهٔ بازنگری پیشرفت پروژه", { size: 40, bold: true })],
}));
children.push(new Paragraph({
  bidirectional: true, alignment: AlignmentType.CENTER,
  spacing: { line: 460, lineRule: "atLeast", after: 120 },
  children: [fa("استقرار روی گیت‌هاب و پایگاه دادهٔ نئون — نسخهٔ v5.0", { size: 28, bold: true, color: ACCENT })],
}));
children.push(new Paragraph({
  bidirectional: true, alignment: AlignmentType.CENTER,
  spacing: { after: 200 },
  children: [en("AloShetab — GitHub & Neon Deployment Review Minutes", { size: 20, color: GRAY })],
}));

const infoRows = [
  ["تاریخ جلسه", "شنبه ۳۰ آبان ۱۴۰۵ (معادل ۲۱ نوامبر ۲۰۲۶)"],
  ["نوع و محل برگزاری", "جلسهٔ بازنگری از راه دور (بررسی وضعیت ریپو، Workflows و دیتابیس)"],
  ["شرکت‌کنندگان", "کارفرما/مالک پروژه (حساب گیت‌هاب: parsaabesta) — تیم فنی الو شتاب (تولیدکنندهٔ سیستم)"],
  ["مسئول جلسه", "کارفرما/مالک پروژه"],
  ["منشور صورتجلسه", "تیم فنی الو شتاب"],
  ["موضوع اصلی", "بازنگری پیشرفت استقرار روی گیت‌هاب و نئون، صحت‌سنجی بستهٔ انتشار v5.0 و تعیین اقدامات باقی‌مانده"],
];
children.push(table(infoRows.map(([k, v]) => row([
  cell(fa(k, { bold: true, size: 22 }), { w: 24, fill: "F6F8FA" }),
  cell([fa(v, { size: 22 })], { w: 76 }),
])), {}));

// =====================================================================
// 2) دستور جلسه
// =====================================================================
children.push(h1("۱. دستور جلسه"));
[
  "مرور تحویلی‌های پروژه تا امروز (پیام‌های ۱ تا ۲۰) و تثبیت وضعیت نسخهٔ فعلی v5.0؛",
  "بررسی آمادگی مسیر استقرار روی گیت‌هاب (چهار Workflow آمادهٔ اجرا) و پیش‌نیازهای آن؛",
  "صحت‌سنجی بستهٔ انتشار و شبیه‌سازی کامل مسیر نئون (ساخت اسکیما و بارگذاری کامل داده‌ها) در محیط فنی؛",
  "تعیین اقدامات باقی‌مانده، مسئولان و ترتیب اجرا تا انتشار نهایی روی aloshetab.ir.",
].forEach((t, i) => children.push(item(i + 1, fa(t))));

// =====================================================================
// 3) مرور پیشرفت پروژه تا امروز
// =====================================================================
children.push(h1("۲. مرور پیشرفت پروژه تا امروز"));
children.push(p([
  fa("تا تاریخ این جلسه، "),
  fa("تمام پیام‌های ۱ تا ۲۰ کارفرما اجرا و تحویل شده است", { bold: true }),
  fa(" و بستهٔ انتشار جاری سامانه، نسخهٔ "),
  en("v5.0"),
  fa(" است (نسخهٔ سامانه در دیتابیس: "),
  en("v5.0-IR"),
  fa("). مسیر تکمیل‌شدهٔ پروژه به‌اختصار: هستهٔ عملکردی و رابط کاربری (پیام‌های ۵ و ۶)، تست و بستهٔ استقرار Production (پیام‌های ۷ و ۸)، اپلیکیشن‌های چندسکویی اندروید/iOS/ویندوز (پیام ۹)، استقرار دامنه و میز خدمات نسخهٔ ۲ (پیام ۱۰)، میز کالا و پنل مدیریتی (پیام ۱۱)، اصلاحات پرداخت و قیمت‌گذاری (پیام ۱۲)، فروشگاه‌ها و اتصال لحظه‌ای به نرخ‌های بازار (پیام ۱۳)، پلن قیمت‌گذاری v3.0 و فهرست کامل انبارها و نسخهٔ ایران/جهانی (پیام ۱۴)، پلن مالی V4.0 (پورسانت یک‌بارمصرف معرف)، پلن مالی v4.1 و پاداش سقف‌دار دوره‌ای و سخت‌سازی امنیتی در V4.2/V5.0 (پیام‌های ۱۸ تا ۲۰)."),
]));
children.push(p([
  fa("خروجی فعلی قابل استقرار شامل: بستهٔ کامل سورس "),
  en("alo_shetab_release_v5.0.zip"),
  fa("، بستهٔ هاست رایگان "),
  en("alo_shetab_freehost_v5.0.zip"),
  fa("، سه اپ اندروید امضاشده (مشتری ایران، مشتری جهانی و پنل مدیریت) با نسخهٔ V5.0، دو بستهٔ ویندوز پرتابل، راهنمای استقرار "),
  en("DEPLOYMENT-V5.0.md"),
  fa(" و جمع‌کنترل‌های "),
  en("SHA-256"),
  fa(" است. مطابق پیام ۲۰، منطق پاداش سقف‌دار دوره‌ای و هدرهای امنیتی سمت سرور است و اپ‌های موجود بدون بازسازی معتبرند."),
]));

// =====================================================================
// 4) وضعیت استقرار روی گیت‌هاب
// =====================================================================
children.push(h1("۳. وضعیت استقرار روی گیت‌هاب"));
children.push(p([
  fa("چهار فایل Workflow برای مسیر «گیت‌هاب + نئون + ورسل» تهیه و نهایی شده است. همگی از نوع "),
  en("workflow_dispatch"),
  fa(" (اجرای دستی از تب Actions) هستند و ترتیب مشخصی دارند. تصویر داکری نسخهٔ 5.0.0 نیز روی "),
  en("ghcr.io/parsaabesta/aloshetab:5.0.0"),
  fa(" ساخته و منتشر می‌شود تا مسیر ClawCloud Run نیز بدون تغییر باز بماند."),
]));
children.push(tableTitle("جدول ۱ — فایل‌های Workflow آماده و کارکرد هر یک"));
const wfRows = [
  ["aloshetab-extract-to-repo.yml", "بازکردن بستهٔ v5.0 در ریشهٔ ریپو، افزودن vercel.json و تبدیل اسکیما به PostgreSQL و ثبت Commit", "بودن alo_shetab_release_v5.0.zip در ریشهٔ ریپو", "آماده"],
  ["aloshetab-seed-neon.yml", "بررسی Secret، ساخت جداول در نئون، اجرای شش Seed و ثبت نسخهٔ v5.0-IR", "Secret با نام DATABASE_URL (رشتهٔ Pooled نئون)", "آماده"],
  ["aloshetab-deploy-neon.yml", "نسخهٔ یک‌مرحله‌ای: استخراج + ساخت جداول + بارگذاری داده‌ها + ثبت نسخه، در یک اجرا", "بستهٔ v5.0 در ریشه + Secret DATABASE_URL", "آماده"],
  ["aloshetab-docker.yml", "ساخت تصویر Docker نسخهٔ 5.0.0 و انتشار روی GHCR برای مسیر ClawCloud", "بستهٔ v5.0 در ریشهٔ ریپو", "آماده"],
];
children.push(table([
  row([
    headCell("فایل Workflow", 24),
    headCell("کارکرد", 40),
    headCell("پیش‌نیاز اجرا", 24),
    headCell("وضعیت", 12),
  ], { header: true }),
  ...wfRows.map(r => row([
    cell([en(r[0], { size: 20, color: INK })], { w: 24 }),
    cell(fa(r[1], { size: 21 }), { w: 40 }),
    cell(fa(r[2], { size: 21 }), { w: 24 }),
    cell(fa(r[3], { bold: true, size: 21, color: ACCENT }), { w: 12, align: AlignmentType.CENTER }),
  ])),
]));
children.push(p([
  fa("نکتهٔ جلسه: از محیط فنی فعلی امکان پایش زندهٔ اجرای "),
  en("GitHub Actions"),
  fa(" وجود ندارد (اعتبارنامهٔ گیت‌هاب در این محیط نگهداری نمی‌شود و Secretها فقط در خود گیت‌هاب در دسترس‌اند). بنابراین اجرای و مشاهدهٔ نتیجهٔ هر چهار Workflow باید با ورود مالک به تب Actions ریپو انجام شود؛ راهنمای دقیق کلیک‌به‌کلیک در جدول ۳ همین صورتجلسه آمده است."),
], { before: 120 }));

// =====================================================================
// 5) صحت‌سنجی بسته و شبیه‌سازی کامل نئون
// =====================================================================
children.push(h1("۴. صحت‌سنجی بستهٔ انتشار و شبیه‌سازی کامل نئون"));
children.push(p([
  fa("در جلسهٔ امروز سه بررسی انجام و همگی بدون خطا گذرانده شد:"),
]));
children.push(item("الف", [
  fa("صحت بستهٔ انتشار: مقدار "),
  en("SHA-256"),
  fa(" فایل "),
  en("alo_shetab_release_v5.0.zip"),
  fa(" با فایل مرجع "),
  en("CHECKSUMS-v5.0.0.sha256"),
  fa(" یکسان است؛ مقدار:")], { after: 40 }));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER, bidirectional: true, spacing: { after: 140, line: 260, lineRule: "atLeast" },
  children: [new TextRun({ text: "e5fd87d6e015d6bd42028c33f1103a3b1f7099c3e668b5db0af9f2b79673caae", rightToLeft: false, size: 18, color: GRAY, font: { ascii: "DejaVu Sans Mono", hAnsi: "DejaVu Sans Mono", cs: "DejaVu Sans Mono" } })],
}));
children.push(p([fa("یعنی نسخهٔ موجود برای آپلود، همان نسخهٔ تأییدشدهٔ تحویل است.")], { after: 140 }));
children.push(item("ب", [
  fa("سلامت محتوای بسته: هر شش اسکریپت Seed مورد نیاز Workflowها ("),
  en("seed104, seed_v2, seed_p11, seed_p13, seed_p14, seed_p14_contacts"),
  fa(") و همهٔ فایل‌های دادهٔ وابستهٔ آن‌ها (کاتالوگ ۱۰۴ خدمت، کاتالوگ غنی‌شدهٔ چندزبانه، جزئیات ایران و جهان، کاتالوگ جهانی نسخهٔ ۲) درون بسته موجودند؛ یعنی اجرای Seedها روی ریپوی گیت‌هاب به هیچ فایل بیرونی نیاز ندارد."),
]));
children.push(item("ج", [
  fa("شبیه‌سازی کامل مسیر نئون (Dry-Run): دقیقاً همان گام‌های "),
  en("aloshetab-seed-neon.yml"),
  fa(" — تبدیل اسکیما، ساخت جداول با "),
  en("prisma db push"),
  fa("، اجرای شش Seed و ثبت نسخهٔ "),
  en("v5.0-IR"),
  fa(" — روی یک "),
  en("PostgreSQL 18.7"),
  fa(" واقعی اجرا شد و تمام گام‌ها با موفقیت گذرانده شد. نتیجه در جدول ۲ آمده است."),
]));
children.push(tableTitle("جدول ۲ — نتیجهٔ شبیه‌سازی: جداول ساخته‌شده و شمارش ردیف‌ها پس از بارگذاری"));
const dbRows = [
  ["Service", "۲۲۶", "کاتالوگ کامل خدمات (نسخهٔ ایران + جهانی)"],
  ["ServiceDetail", "۱٬۵۷۳", "ریزجزئیات تیک‌خور هر خدمت با قیمت"],
  ["Product", "۲۷", "میز کالا (نرم‌افزار + کالا) با قیمت مرجع روز"],
  ["ProductOffer", "۷۷", "پیشنهاد قیمت فروشگاه‌ها و استعلام انبارها"],
  ["Part", "۴۰", "قطعات سفارش خرید"],
  ["Warehouse", "۱۳", "فهرست کامل انبارها با تلفن/سایت/آدرس"],
  ["Store", "۸", "فروشگاه‌های مرجع بازار"],
  ["AdminUser", "۲", "مالک (owner) + ادمین"],
  ["Worker", "۲", "کارشناسان فنی"],
  ["Setting", "۱۲", "تنظیمات مالی و عملیاتی، شامل VERSION = v5.0-IR"],
];
children.push(table([
  row([
    headCell("جدول دیتابیس", 28),
    headCell("تعداد ردیف", 18),
    headCell("شرح", 54),
  ], { header: true }),
  ...dbRows.map(r => row([
    cell([en(r[0], { size: 20, color: INK })], { w: 28 }),
    cell(fa(r[1], { size: 21 }), { w: 18, align: AlignmentType.CENTER }),
    cell(fa(r[2], { size: 21 }), { w: 54 }),
  ])),
]));
children.push(p([
  fa("جمع ردیف‌های بارگذاری‌شده در این مسیر "),
  fa("۱٬۹۸۰ ردیف در ۳۴ جدول", { bold: true }),
  fa(" است و جداول عملیاتی (سفارش، پرداخت، فاکتور کالا و رویدادها) تمیز و صفر هستند — یعنی دیتابیسِ آمادهٔ بهره‌برداری بدون دادهٔ آزمونی. با گذران این شبیه‌سازی، سالم بودن کامل مسیر نئون اثبات شد و تنها عاملِ اجرای واقعی، رشتهٔ اتصال نئون در قالب Secret است."),
], { before: 120 }));

// =====================================================================
// 6) مصوبات جلسه
// =====================================================================
children.push(h1("۵. مصوبات جلسه"));
[
  "مسیر استقرار اصلی، «گیت‌هاب + نئون + ورسل» تعیین شد و مسیر داکری (ClawCloud Run با تصویر GHCR) به‌عنوان مسیر جایگزین/رزرو حفظ می‌شود.",
  "برای بارگذاری داده‌ها، روش کاتالوگ رسمی از نو (شش Seed) مبنای قرار گرفت؛ مهاجرت کامل دادهٔ توسعه‌ای SQLite فقط در صورت نیاز آیندهٔ مالک بررسی می‌شود.",
  "اجرای Workflowها به ترتیب مصوب شد: نخست extract-to-repo، سپس seed-neon (یا در صورت ترجیح، deploy-neon به‌صورت یک‌مرحله‌ای) و در پایان build-aloshetab برای انتشار تصویر GHCR.",
  "رشتهٔ اتصال نئون فقط به‌صورت Secret با نام DATABASE_URL در گیت‌هاب نگهداری می‌شود؛ ثبت آن در هیچ فایل، چت یا سندی ممنوع است.",
  "پس از انتشار، آزمون پذیرش ۱۸ سنجه‌ای (post_deploy_check.py) پیش از اعلام «بهره‌برداری» اجباری است.",
].forEach((t, i) => children.push(item(i + 1, fa(t))));

// =====================================================================
// 7) اقدامات باقی‌مانده و مسئولان
// =====================================================================
children.push(h1("۶. اقدامات باقی‌مانده، مسئولان و ترتیب اجرا"));
children.push(p([
  fa("بر اساس بازنگری امروز، کار فنی تا مرحلهٔ «آماده به اجرا» تکمیل است؛ اقدامات باقی‌مانده نیازمند دسترسی مالک به حساب گیت‌هاب، نئون و ورسل است. جدول ۳ ترتیب دقیق اجرا را نشان می‌دهد."),
]));
children.push(tableTitle("جدول ۳ — اقدامات باقی‌مانده تا انتشار نهایی (به ترتیب اجرا)"));
const actRows = [
  ["۱", "ساخت پروژهٔ Neon با نام aloshetab (ناحیهٔ AWS Frankfurt) و کپی رشتهٔ اتصال Pooled", "مالک", "ثبت‌نام رایگان در neon.com بدون کارت بانکی"],
  ["۲", "افزودن Secret با نام DATABASE_URL در مسیر Settings → Secrets and variables → Actions", "مالک", "مقدار: رشتهٔ postgresql://… نئون؛ محرمانه"],
  ["۳", "ساخت ریپوی عمومی/خصوصی aloshetab و آپلود alo_shetab_release_v5.0.zip در ریشه", "مالک", "بسته از پوشهٔ تحویل؛ صحت با CHECKSUMS-v5.0.0.sha256"],
  ["۴", "آپلود چهار فایل Workflow در مسیر .github/workflows/ ریپو", "مالک", "نام فایل‌ها طبق جدول ۱"],
  ["۵", "اجرای دستی extract-to-repo از تب Actions (Run workflow)", "مالک", "خروجی: سورس در ریشهٔ ریپو + vercel.json + اسکیمای PostgreSQL"],
  ["۶", "اجرای دستی seed-neon (یا deploy-neon به‌صورت یک‌مرحله‌ای)", "مالک", "خروجی: ۳۴ جدول + ۱٬۹۸۰ ردیف + نسخهٔ v5.0-IR — مطابق شبیه‌سازی امروز"],
  ["۷", "اجرای دستی build-aloshetab برای ساخت و انتشار تصویر GHCR نسخهٔ 5.0.0", "مالک", "اختیاری؛ برای مسیر رزرو ClawCloud"],
  ["۸", "ورود به vercel.com با گیت‌هاب، Import ریپو و افزودن متغیر DATABASE_URL و سپس Deploy", "مالک", "vercel.json دستور Build صحیح را خودکار اعمال می‌کند"],
  ["۹", "افزودن دامنه‌های aloshetab.ir و www.aloshetab.ir در ورسل و ثبت رکوردهای DNS (A: 76.76.21.21 و CNAME: cname.vercel-dns.com)", "مالک", "گواهی HTTPS خودکار صادر می‌شود"],
  ["۱۰", "اجرای آزمون پذیرش post_deploy_check.py روی دامنهٔ نهایی و اعلام بهره‌برداری", "مالک + تیم فنی", "۱۸ سنجه؛ در صورت خطا بازگشت به جدول عیب‌یابی"],
];
children.push(table([
  row([
    headCell("گام", 8),
    headCell("اقدام", 48),
    headCell("مسئول", 14),
    headCell("ملاحظات", 30),
  ], { header: true }),
  ...actRows.map(r => row([
    cell(fa(r[0], { size: 21 }), { w: 8, align: AlignmentType.CENTER }),
    cell(fa(r[1], { size: 21 }), { w: 48 }),
    cell(fa(r[2], { size: 21 }), { w: 14, align: AlignmentType.CENTER }),
    cell(fa(r[3], { size: 20, color: GRAY }), { w: 30 }),
  ])),
]));

// =====================================================================
// 8) ریسک‌ها و یادداشت‌ها
// =====================================================================
children.push(h1("۷. ریسک‌ها و یادداشت‌ها"));
children.push(p([
  fa("۱) دسترسی بازدیدکنندگان داخل ایران: "),
  fa("در وضعیت فعلی، بازدیدکننده‌های داخل ایران هنگام بازکردن دامنه‌های ورسل ممکن است خطای "),
  en("403"),
  fa(" بگیرند. مصوب شد پس از انتشار، Name Server دامنه به Cloudflare رایگان منتقل شود تا سرویس از لبهٔ Cloudflare ارائه شود؛ در صورت نیاز به سرور درون‌ایرانی، مسیر الف (سرور/ClawCloud) جایگزین می‌شود."),
]));
children.push(p([
  fa("۲) پلن Hobby ورسل: این پلن برای پروژهٔ غیرتجاری است؛ هم‌زمان با آغاز درآمد تجاری، ارتقا به پلن Pro در برنامهٔ هزینه‌ها قرار می‌گیرد."),
]));
children.push(p([
  fa("۳) محرمانگی: رشتهٔ اتصال نئون و رمزهای پنل فقط در Secretها و دیتابیس نگهداری می‌شود؛ مطابق قاعدهٔ مادهٔ محرمانگی پیام ۲۰، اسناد تریگر پاداش و جزئیات مالی صرفاً در دیتابیس و ایمیل بک‌اند است و در هیچ رابط کاربری نمایش داده نمی‌شود."),
]));
children.push(p([
  fa("۴) پایش اجراها: از آنجا که اجرای Workflowها دستی است، پس از هر اجرا، وضعیت سبز/قرمز در تب Actions بررسی شود؛ لاگ کامل هر گام در همان صفحه در دسترس است و در صورت شکست، پیام خطا مبناعی عیب‌یابی خواهد بود. صحت نهایی داده‌ها نیز با مقایسهٔ شمارش ردیف‌ها با جدول ۲ کنترل می‌شود."),
]));

// =====================================================================
// 9) امضاها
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
  ...signRows.map(r => row([
    cell(fa(r[0], { bold: true, size: 21 }), { w: 30 }),
    cell(fa("………………………………", { size: 21 }), { w: 30 }),
    cell(fa("                 ", { size: 21 }), { w: 22 }),
    cell(fa("        /        /        ", { size: 21 }), { w: 18 }),
  ])),
]));
children.push(p([fa("پایان صورتجلسه — نسخهٔ ۱٫۰", { size: 20, color: GRAY })], { align: AlignmentType.CENTER, before: 240 }));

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
  const out = "/home/z/my-project/download/صورتجلسه-AloShetab-GitHub-Neon.docx";
  fs.writeFileSync(out, buf);
  console.log("WROTE", out, buf.length, "bytes");
});
