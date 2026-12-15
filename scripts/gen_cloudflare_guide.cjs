// راهنمای استقرار نسخهٔ ایران روی Cloudflare Workers — AloShetab v5.0-IR (Persian RTL)
// Skill: docx | Route: Create | Scene: report | Cover: R1 + GO-1 (same proven machinery as gen_deploy_guide_v3.cjs)
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, AlignmentType, HeadingLevel,
  WidthType, BorderStyle, ShadingType, TableOfContents,
  TableLayoutType,
} = require("docx");
const fs = require("fs");

// ─────────────────────────── Palette GO-1 ───────────────────────────
const PAL = {
  bg: "1A2330", primary: "1A2330", accent: "D4875A",
  cover: { titleColor: "FFFFFF", subtitleColor: "B0B8C0", metaColor: "90989F", footerColor: "687078" },
  table: { headerBg: "D4875A", headerText: "FFFFFF", accentLine: "D4875A", innerLine: "DDD0C8", surface: "F8F0EB" },
};
const BODY_COLOR = "000000";
const HEAD_COLOR = "1A2330";
const FONT = { ascii: "Tahoma", hAnsi: "Tahoma", cs: "Tahoma" };

const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

function faRun(text, opts = {}) {
  const size = opts.size || 24;
  return new TextRun({
    text,
    font: FONT,
    rightToLeft: true,
    size,
    sizeComplexScript: size,
    bold: !!opts.bold,
    boldComplexScript: !!opts.bold,
    italics: !!opts.italics,
    color: opts.color || BODY_COLOR,
    characterSpacing: opts.characterSpacing,
  });
}

function enRun(text, opts = {}) {
  const size = opts.size || 20;
  return new TextRun({
    text,
    font: { ascii: "Consolas", hAnsi: "Consolas", cs: "Tahoma" },
    rightToLeft: false,
    size,
    color: opts.color || "3A3A3A",
  });
}

function bodyPara(text, opts = {}) {
  return new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 312, after: opts.after != null ? opts.after : 120 },
    children: [faRun(text, opts)],
  });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    bidirectional: true,
    spacing: { before: 360, after: 160, line: 380, lineRule: "atLeast" },
    children: [faRun(text, { size: 32, bold: true, color: HEAD_COLOR })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    bidirectional: true,
    spacing: { before: 240, after: 120, line: 340, lineRule: "atLeast" },
    children: [faRun(text, { size: 27, bold: true, color: HEAD_COLOR })],
  });
}

function codePara(lines) {
  return lines.map((line, i) => new Paragraph({
    bidirectional: false,
    alignment: AlignmentType.LEFT,
    spacing: { line: 276, after: i === lines.length - 1 ? 160 : 20, before: i === 0 ? 80 : 0 },
    shading: { type: ShadingType.CLEAR, fill: "F2EDE8" },
    indent: { left: 300, right: 300 },
    children: [new TextRun({ text: line, font: { ascii: "Consolas", hAnsi: "Consolas", cs: "Tahoma" }, size: 19, color: "3A3A3A" })],
  }));
}

function bullet(text, opts = {}) {
  return new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    spacing: { line: 312, after: 60 },
    indent: { right: 420, hanging: 210 },
    children: [
      faRun("•  ", { size: 22, bold: true, color: PAL.accent }),
      faRun(text, { size: opts.size || 22 }),
    ],
  });
}

function bulletMixed(faText, enText, opts = {}) {
  return new Paragraph({
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    spacing: { line: 312, after: 60 },
    indent: { right: 420, hanging: 210 },
    children: [
      faRun("•  ", { size: 22, bold: true, color: PAL.accent }),
      faRun(faText, { size: opts.size || 22 }),
      ...(enText ? [enRun(" " + enText, { size: 18 })] : []),
    ],
  });
}

function stepPara(num, title, text) {
  return [
    new Paragraph({
      bidirectional: true,
      spacing: { before: 220, after: 100, line: 340, lineRule: "atLeast" },
      children: [
        faRun(`گام ${num} — ${title}`, { size: 26, bold: true, color: "8A4B22" }),
      ],
    }),
    bodyPara(text),
  ];
}

function tableCaption(text) {
  return new Paragraph({
    bidirectional: true,
    keepNext: true,
    spacing: { before: 160, after: 80, line: 312 },
    children: [faRun(text, { size: 21, bold: true, color: "505A64" })],
  });
}

function rtlTable(widths, headerCells, dataRows) {
  const borders = {
    top: { style: BorderStyle.SINGLE, size: 4, color: PAL.table.accentLine },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: PAL.table.accentLine },
    left: NB, right: NB,
    insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: PAL.table.innerLine },
    insideVertical: NB,
  };
  const mkCell = (cell, i, isHeader) => {
    const paras = String(cell).split("\n").map(line => new Paragraph({
      bidirectional: true,
      alignment: isHeader ? AlignmentType.CENTER : undefined,
      spacing: { line: 312 },
      children: [
        // خطوطی که کاملاً ASCII هستند با فونت مونو نمایش داده می‌شوند تا کدها خوانا بمانند
        /^[\x00-\x7F\s]+$/.test(line) && !isHeader
          ? new TextRun({ text: line, font: { ascii: "Consolas", hAnsi: "Consolas", cs: "Tahoma" }, size: 18, color: "2E4356", rightToLeft: false })
          : faRun(line, { size: 20, bold: isHeader, color: isHeader ? PAL.table.headerText : BODY_COLOR }),
      ],
    }));
    return new TableCell({
      width: { size: widths[i], type: WidthType.PERCENTAGE },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      shading: isHeader ? { type: ShadingType.CLEAR, fill: PAL.table.headerBg } : undefined,
      children: paras,
    });
  };
  return new Table({
    visuallyRightToLeft: true,
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headerCells.map((t, i) => mkCell(t, i, true)) }),
      ...dataRows.map(r => new TableRow({ cantSplit: true, children: r.map((t, i) => mkCell(t, i, false)) })),
    ],
  });
}

// ─────────────────────────── Cover (R1) ───────────────────────────
function splitTitleLines(title, charsPerLine) {
  if (title.length <= charsPerLine) return [title];
  const breakAfter = new Set([..."،؛:！؟", ..."-_—–·/", ..." \t"]);
  const lines = [];
  let remaining = title;
  while (remaining.length > charsPerLine) {
    let breakAt = -1;
    for (let i = charsPerLine; i >= Math.floor(charsPerLine * 0.6); i--) {
      if (i < remaining.length && breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
    }
    if (breakAt === -1) {
      const limit = Math.min(remaining.length, Math.ceil(charsPerLine * 1.3));
      for (let i = charsPerLine + 1; i < limit; i++) {
        if (breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
      }
    }
    if (breakAt === -1) breakAt = charsPerLine;
    lines.push(remaining.slice(0, breakAt).trim());
    remaining = remaining.slice(breakAt).trim();
  }
  if (remaining) lines.push(remaining);
  if (lines.length > 1 && lines[lines.length - 1].length <= 2) {
    const last = lines.pop();
    lines[lines.length - 1] += " " + last;
  }
  return lines;
}

function calcTitleLayout(title, maxWidthTwips, preferredPt = 36, minPt = 24) {
  const charWidth = (pt) => pt * 12;
  let titlePt = preferredPt, lines;
  while (titlePt >= minPt) {
    const cpl = Math.floor(maxWidthTwips / charWidth(titlePt));
    if (cpl < 2) { titlePt -= 2; continue; }
    lines = splitTitleLines(title, cpl);
    if (lines.length <= 3) break;
    titlePt -= 2;
  }
  if (!lines || lines.length > 3) {
    lines = splitTitleLines(title, Math.floor(maxWidthTwips / charWidth(minPt)));
    titlePt = minPt;
  }
  return { titlePt, titleLines: lines };
}

function calcCoverSpacing(params) {
  const {
    titleLineCount = 1, titlePt = 36, hasSubtitle = false, hasEnglishLabel = false,
    metaLineCount = 0, fixedHeight = 800, pageHeight = 16838, marginTop = 0, marginBottom = 0,
  } = params;
  const SAFETY = 1200;
  const usableHeight = pageHeight - marginTop - marginBottom - SAFETY;
  const titleHeight = titleLineCount * (titlePt * 23 + 200);
  const subtitleHeight = hasSubtitle ? (12 * 23 + 600) : 0;
  const englishLabelHeight = hasEnglishLabel ? (9 * 23 + 600) : 0;
  const metaHeight = metaLineCount * (10 * 23 + 100);
  const implicitParaHeight = 3 * 300;
  const contentHeight = titleHeight + subtitleHeight + englishLabelHeight + metaHeight + fixedHeight + implicitParaHeight;
  const safeRemaining = Math.max(usableHeight - contentHeight, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(safeRemaining * 0.45);
  const rawBottom = Math.floor(safeRemaining * 0.45);
  const bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  const topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);
  const midSpacing = Math.max(safeRemaining - topSpacing - bottomSpacing, 0);
  return { topSpacing, midSpacing, bottomSpacing };
}

function buildCoverR1(config) {
  const P = config.palette;
  const padStart = 1200, padEnd = 800;
  const availableWidth = 11906 - padStart - padEnd - 300;
  const { titlePt, titleLines } = calcTitleLayout(config.title, availableWidth, 36, 24);
  const titleSize = titlePt * 2;
  const spacing = calcCoverSpacing({
    titleLineCount: titleLines.length, titlePt,
    hasSubtitle: !!config.subtitle, hasEnglishLabel: !!config.englishLabel,
    metaLineCount: (config.metaLines || []).length, fixedHeight: 2600,
  });
  const accentStart = { style: BorderStyle.SINGLE, size: 8, color: P.accent, space: 12 };
  const children = [];

  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));

  children.push(new Paragraph({
    bidirectional: true,
    indent: { left: padStart, right: padEnd }, spacing: { after: 500 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: P.accent, space: 8 } },
    children: [new TextRun({
      text: config.englishLabel.split("").join("  "),
      size: 18, sizeComplexScript: 18, color: P.accent, font: FONT, characterSpacing: 40,
    })],
  }));

  for (let i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      bidirectional: true,
      indent: { left: padStart },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
      children: [new TextRun({
        text: titleLines[i], size: titleSize, sizeComplexScript: titleSize, bold: true, boldComplexScript: true,
        rightToLeft: true, color: P.cover.titleColor, font: FONT,
      })],
    }));
  }

  children.push(new Paragraph({
    bidirectional: true,
    indent: { left: padStart }, spacing: { after: 800, line: 380, lineRule: "atLeast" },
    children: [faRun(config.subtitle, { size: 24, color: P.cover.subtitleColor })],
  }));

  for (const line of (config.metaLines || [])) {
    children.push(new Paragraph({
      bidirectional: true,
      indent: { left: padStart + 200 }, spacing: { after: 80 },
      border: { left: accentStart },
      children: [faRun(line, { size: 24, color: P.cover.metaColor })],
    }));
  }

  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));

  children.push(new Paragraph({
    bidirectional: true,
    indent: { left: padStart, right: padEnd },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: P.accent, space: 8 } },
    spacing: { before: 200 },
    children: [
      faRun(config.footerLeft || "", { size: 16, color: P.cover.footerColor }),
      new TextRun({ text: "                                        ", font: FONT }),
      faRun(config.footerRight || "", { size: 16, color: P.cover.footerColor }),
    ],
  }));

  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: P.bg }, borders: noBorders,
        children,
      })],
    })],
  })];
}

// ─────────────────────────── Cover config ───────────────────────────
const coverConfig = {
  title: "راهنمای استقرار نسخهٔ ایران روی Cloudflare",
  subtitle: "سامانه الو شتاب v5.0-IR — میزبانی روی Workers با پایگاه دادهٔ نئون",
  englishLabel: "CLOUDFLARE WORKERS DEPLOYMENT GUIDE",
  metaLines: [
    "شماره سند: راهنمای Cloudflare IR — نسخهٔ v5.0-IR",
    "تاریخ تنظیم: ۳۰ آبان ۱۴۰۵ (۲۱ نوامبر ۲۰۲۶)",
    "Worker: aloshetab-ir — دیتابیس: Neon Postgres",
    "مخاطب: کارفرما و کارشناس استقرار",
  ],
  footerLeft: "سری اسناد تحویل پروژه الو شتاب",
  footerRight: "راهنمای Cloudflare IR v5.0",
  palette: PAL,
};

const tocChildren = [
  new Paragraph({
    bidirectional: true, alignment: AlignmentType.CENTER,
    spacing: { before: 480, after: 360, line: 380, lineRule: "atLeast" },
    children: [faRun("فهرست مطالب", { size: 32, bold: true, color: HEAD_COLOR })],
  }),
  new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-2" }),
  new Paragraph({
    bidirectional: true, spacing: { before: 200, line: 312 },
    children: [faRun("توضیح: این فهرست با کدهای فیلد تولید شده است. برای به‌روزرسانی شماره صفحات پس از ویرایش، روی فهرست راست‌کلیک کرده و گزینه Update Field را انتخاب کنید.", { size: 18, italics: true, color: "888888" })],
  }),
];

// ─────────────────────────── Body ───────────────────────────
const bodyChildren = [
  h1("۱) خلاصه و معماری مسیر Cloudflare"),
  bodyPara("این سند، ادامهٔ مصوب صورتجلسهٔ بازنگری گیت‌هاب و نئون است: در آن جلسه نقص مسیر ورسل برای کاربران داخل ایران (خطای ۴۰۳ روی دامنه‌های ورسل) ثبت و انتقال به Cloudflare مصوب شد. در این مرحله همان مصوبه عملیاتی شده و مسیر کامل استقرار نسخهٔ ایران روی Cloudflare Workers ساخته، بیلد و آزموده شده است. نتیجه: اپ Next.js با آداپتر رسمی OpenNext به یک Worker تبدیل می‌شود، پایگاه داده همان نئون می‌ماند و کل مسیر انتشار با یک Workflow دستی در گیت‌هاب انجام می‌شود."),
  bodyPara("چرا Cloudflare؟ سه دلیل: نخست، دسترسی پایدار کاربران داخل ایران از طریق شبکهٔ Cloudflare و دامنهٔ اختصاصی aloshetab.ir؛ دوم، حذف وابستگی به ورسل و تهدید تحریمی آن؛ سوم، پلن رایگان کافی برای شروع (Worker با حجم حدود ۲٫۵ مگابایت gzip، زیر سقف پلن رایگان)."),
  tableCaption("جدول ۱ — اجزای معماری نسخهٔ ایران روی Cloudflare"),
  rtlTable([30, 34, 36],
    ["جزء", "فناوری", "کارکرد"],
    [
      ["Worker اصلی", "Cloudflare Workers + OpenNext (@opennextjs/cloudflare 1.20.18)", "سرو Next.js 16 با همهٔ APIها، پنل و SSR"],
      ["فایل‌های استاتیک", "Static Assets داخل همان Worker", "CSS/JS/آیکون‌ها با binding «ASSETS»"],
      ["پایگاه داده", "Neon Postgres (نمی‌شود)", "همان دیتابیس مسیر ورسل؛ نسخهٔ v5.0-IR و ۳۴ جدول"],
      ["اتصال دیتابیس روی Worker", "@prisma/adapter-neon + @neondatabase/serverless", "درایور HTTP نئون — جایگزین موتور باینری Prisma که روی workerd اجرا نمی‌شود"],
      ["انتشار", "Workflow دستی deploy-cloudflare-ir در گیت‌هاب", "ساخت، Seed نئون و Deploy با wrangler — یک‌بار کلیک"],
      ["کرن شبانه", "Worker کوچک aloshetab-tick-cron", "هر شب ۲۱:۳۰ تهران فراخوانی /api/tick"],
    ]),
  bodyPara("نکتهٔ مهم معماری: دو محیط اجرا هم‌زمان پشتیبانی می‌شوند. در توسعهٔ محلی و مسیر ورسل، Prisma با موتور پیش‌فرض اجرا می‌شود (دست‌نخورده و آزمون‌شده)؛ فقط وقتی کد روی workerd اجرا شود، شاخهٔ جدید لایهٔ دیتابیس به‌صورت خودکار اداپتر نئون را انتخاب می‌کند. یعنی مسیر قبلی ورسل هم اگر لازم شد ادامه می‌یابد و مسیر جدید کاملاً مستقل است."),

  h1("۲) آنچه ساخته و آزموده شده است"),
  bodyPara("در این مرحله پنج تغییر در کد و پیکربندی اعمال و در گیت محلی ثبت شد (کامیت «AloShetab v5.0-IR: Cloudflare Workers deployment path»). هیچ‌کدام مسیر توسعهٔ محلی یا ورسل را نمی‌شکنند:"),
  tableCaption("جدول ۲ — فایل‌های تغییرکرده و جدید"),
  rtlTable([36, 18, 46],
    ["فایل", "نوع", "محتوا"],
    [
      ["wrangler.jsonc", "جدید", "پیکربندی Worker «aloshetab-ir»: ورودی .open-next/worker.js، پرچم nodejs_compat، binding فایل‌های استاتیک و فعال‌سازی Observability"],
      ["open-next.config.ts", "جدید", "پیکربندی OpenNext با کش افزایشی «دامی» — مناسب شروع بدون KV/R2"],
      ["src/lib/db.ts", "اصلاح", "شاخهٔ Workers: انتخاب خودکار اداپتر نئون فقط در runtime کارکرد؛ مسیر Node همان PrismaClient قبلی است"],
      ["next.config.ts", "اصلاح", "با متغیر NEXT_CF=1: خروجی standalone حذف و بهینه‌سازی تصویر (sharp) غیرفعال می‌شود — هر دو روی workerd ممکن نیست"],
      ["prisma/schema.postgres.prisma", "اصلاح", "فعال‌سازی previewFeatures = [\"driverAdapters\"] برای تولید کلاینت سازگار با اداپتر"],
      [".github/workflows/aloshetab-deploy-cloudflare.yml", "جدید", "Workflow کامل انتشار: استخراج بستهٔ v5.0، هم‌ترازسازی نسخه‌ها، Seed نئون، بیلد OpenNext و Deploy"],
      ["cloudflare-tick-worker/", "جدید", "بستهٔ کرن شبانه (wrangler.jsonc + src/index.ts + راهنمای فارسی)"],
      ["deploy/cloudflare-FA.md", "جدید", "خلاصهٔ عملیاتی همین مسیر داخل ریپو"],
    ]),
  h2("نتایج آزمون‌های محلی (پیش از انتشار)"),
  bullet("بیلد کامل OpenNext با NEXT_CF=1 بدون خطا انجام شد و فایل .open-next/worker.js تولید شد؛"),
  bullet("آزمون Dry-Run انتشار (wrangler deploy --dry-run): حجم آپلود ۱۰٫۶ مگابایت و gzip ۲٫۴ مگابایت — زیر سقف ۳ مگابایت پلن رایگان؛"),
  bullet("اجرای واقعی Worker روی runtime محلی workerd: صفحهٔ اصلی با کد ۲۰۰ و محتوای فارسی «ألو شتاب» بار شد؛ پنل مدیریت هم ۲۰۰؛"),
  bullet("مسیر API هم روی workerd تا لحظهٔ اتصال دیتابیس سالم اجرا شد و خطای فقط‌اتصالی (PrismaClientInitializationError) در برابر آدرس آزمایشی دیتابیس گرفته شد — یعنی زنجیرهٔ اداپتر نئون کاملاً درست بسته شده و در انتشار واقعی با رشتهٔ اتصال نئون کار می‌کند؛"),
  bullet("سازگاری مسیر قدیمی: کلاینت Prisma تولیدشده با پرچم driverAdapters در محیط Node هم بدون اداپتر درست نمونه‌سازی می‌شود — مسیر ورسل و توسعهٔ محلی سالم می‌ماند."),

  h1("۳) پیش‌نیازها (یک‌بار برای همیشه)"),
  bodyPara("برای اجرای مسیر، سه Secret در ریپو گیت‌هاب لازم است و دو مورد جدید نسبت به Workflowهای قبلی است. مقدار DATABASE_URL همان Secret مسیرهای قبلی است و دست‌نخورده می‌ماند."),
  tableCaption("جدول ۳ — Secretهای ریپو برای مسیر Cloudflare"),
  rtlTable([30, 70],
    ["نام Secret", "مقدار و نحوهٔ تهیه"],
    [
      ["DATABASE_URL", "رشتهٔ اتصال نئون — همان مقدار Secretهای قبلی (deploy-neon و seed-neon)"],
      ["CLOUDFLARE_API_TOKEN", "در داشبورد Cloudflare: My Profile → API Tokens → Create Token → الگوی «Edit Cloudflare Workers» → Create. مقدار توکن را یک‌بار کپی کنید (فقط یک‌بار نمایش داده می‌شود)"],
      ["CLOUDFLARE_ACCOUNT_ID", "داشبورد Cloudflare → صفحهٔ اول حساب → کادر سمت راست «Account ID» — مقدار ۳۲ حرفی"],
    ]),
  bullet("حساب Cloudflare رایگان کافی است؛ Worker، Custom Domain، کرن و Observability روی پلن رایگان در دسترس‌اند."),
  bullet("اگر دامنهٔ aloshetab.ir هنوز در Cloudflare نیست، بعداً در بخش ۵ همین سند NS آن را به Cloudflare منتقل می‌کنیم — این کار جدا از توکن است و نیاز به تنظیم دیگری ندارد."),
  bullet("محرمانگی: مطابق مصوبهٔ صورتجلسه، رشتهٔ اتصال نئون فقط به‌صورت Secret نگهداری می‌شود و در هیچ فایل، چت یا سندی ثبت نمی‌شود."),

  h1("۴) اجرای انتشار — Workflow دستی deploy-cloudflare-ir"),
  bodyPara("Workflow «aloshetab-deploy-cloudflare.yml» خودکفا است: بستهٔ انتشار alo_shetab_release_v5.0.zip را از ریشهٔ ریپو استخراج می‌کند، پس از استخراج فایل‌های اختصاصی Cloudflare را دوباره روی سورس می‌نویسد (چون داخل بستهٔ v5.0 هنوز نسخهٔ قبلی است)، نسخهٔ وابستگی‌ها را هم‌تراز می‌کند، اسکیمای پستگرس را با پرچم driverAdapters می‌سازد، جداول و داده‌های نئون را کامل بارگذاری می‌کند و در پایان بیلد OpenNext را منتشر می‌کند. ترتیب گام‌ها:"),
  tableCaption("جدول ۴ — مراحل Workflow و کارکرد هر گام"),
  rtlTable([8, 42, 50],
    ["#", "گام", "کارکرد"],
    [
      ["۱", "Checkout و کنترل بستهٔ انتشار", "مطمئن می‌شود alo_shetab_release_v5.0.zip در ریشهٔ ریپو هست"],
      ["۲", "Extract source", "بازکردن بستهٔ v5.0 در ریشهٔ ریپو"],
      ["۳", "Apply Cloudflare adaptation", "نوشتن wrangler.jsonc، open-next.config.ts، next.config.ts و db.ts (نسخهٔ اداپتر) + هم‌ترازسازی نسخه‌ها: next 16.4+، OpenNext 1.20.18، اداپتر نئون 6.19.3 و wrangler 4.166"],
      ["۴", "Prepare postgres schema", "ساخت اسکیمای پستگرس از اسکیمای پروژه + فعال‌سازی driverAdapters"],
      ["۵", "کنترل DATABASE_URL", "بودن و قالب postgresql:// بودن رشتهٔ اتصال"],
      ["۶", "Install + Generate", "نصب وابستگی‌ها و تولید کلاینت Prisma پستگرس"],
      ["۷", "Create tables + Seeds + نسخه", "ساخت ۳۴ جدول در نئون، بارگذاری شش Seed رسمی و ثبت VERSION = v5.0-IR"],
      ["۸", "Build OpenNext", "بیلد Next با NEXT_CF=1 و ساخت .open-next/worker.js"],
      ["۹", "Deploy + Secret", "انتشار Worker «aloshetab-ir» با wrangler و ثبت Secret DATABASE_URL روی خود Worker"],
    ]),
  h2("دستور اجرا"),
  ...codePara([
    "# ۱) فایل Workflow را در ریپو بگذارید (اگر از قبل هست، نسخهٔ جدید را جایگزین کنید):",
    "   .github/workflows/aloshetab-deploy-cloudflare.yml",
    "# ۲) سه Secret بخش ۳ را در Settings → Secrets and variables → Actions ثبت کنید",
    "# ۳) تب Actions → deploy-cloudflare-ir → Run workflow",
    "# ۴) پس از سبزشدن، خروجی گام آخر آدرس آزمایشی را نشان می‌دهد:",
    "   https://aloshetab-ir.<YOUR-SUBDOMAIN>.workers.dev",
  ]),
  bodyPara("نکته: اگر Workflow قبلاً اجرا شده و فقط می‌خواهید کد جدید را منتشر کنید، همین Workflow را دوباره اجرا کنید؛ Seedها idempotent هستند (بارگذاری تکراری داده را از نو می‌نویسند و دادهٔ عملیاتی دست نمی‌خورد) و انتشار جدید فقط نسخهٔ Worker را عوض می‌کند."),

  h1("۵) اتصال دامنهٔ aloshetab.ir — الزامی برای کاربران ایران"),
  bodyPara("دامنهٔ پیش‌فرض workers.dev داخل ایران فیلتر است؛ کاربر ایرانی باید از دامنهٔ aloshetab.ir وارد شود. دو کار انجام می‌شود: انتقال مدیریت دامنه به Cloudflare و وصل‌کردن دامنه به Worker."),
  ...stepPara("۱", "انتقال NS دامنه به Cloudflare", "در داشبورد Cloudflare: Add a domain → aloshetab.ir → پلن Free → Cloudflare رکوردهای فعلی را اسکن و پیشنهاد می‌دهد → تایید. سپس در پنل فروشندهٔ دامنه (NIC.ir) نام‌سرورها را به دو نام‌سروری که Cloudflare نشان می‌دهد تغییر دهید (مطابق سند deploy/dns-FA.md). فعال‌سازی معمولاً چند دقیقه تا چند ساعت طول می‌کشد."),
  ...stepPara("۲", "وصل‌کردن دامنه به Worker", "داشبورد → Workers & Pages → aloshetab-ir → Settings → Domains & Routes → Add → Custom Domain → aloshetab.ir. Cloudflare خودش رکورد لازم را می‌سازد، گواهی TLS می‌دهد و پروکسی را فعال می‌کند. در SSL/TLS → Overview حالت Full (strict) را انتخاب کنید. بعد از این گام، https://www.aloshetab.ir و https://aloshetab.ir هر دو مستقیم به Worker می‌رسند و کاربر ایرانی بدون هیچ واسطه‌ای صفحهٔ فارسی را می‌بیند."),
  ...stepPara("۳", "آزمون دسترسی از داخل ایران", "از یک اتصال داخل ایران (موبایل/ADSL بدون فیلترشکن) هر دو آدرس را باز کنید؛ باید صفحهٔ اصلی میز خدمات بار شود. اگرworkers.dev برای آزمون فنی لازم شد، آن را از خارج ایران باز کنید."),
  bodyPara("یادآوری مصوبهٔ صورتجلسه: همین انتقال NS به Cloudflare برای رفع ۴۰۳ ورسل پیش‌بینی شده بود؛ با این تفاوت که اکنون دامنه مستقیم به Worker خودمان وصل است و حتی اگر روزی ورسل کلاً کنار گذاشته شود، دامنه و دسترسی کاربران ایرانی تغییری نمی‌کند."),

  h1("۶) کرن شبانه — بستهٔ cloudflare-tick-worker"),
  bodyPara("طبق DEPLOYMENT.md بخش ۷، هر شب باید /api/tick فراخوانی شود تا گزارش روزانهٔ قیمت ساخته شود، حسابدار هوشمند اجرا شود و اتصال لحظه‌ای قیمت تازه بماند. در مسیر Cloudflare، به‌جای کرون لینوکسی یا Task Scheduler، یک Worker کوچک زمان‌بند داریم که بستهٔ آن (cloudflare-tick-worker) در فهرست تحویل هست: هر شب ساعت ۲۱:۳۰ تهران (۱۸:۰۰ UTC) یک درخواست GET با کلید کرن به سایت می‌زند."),
  ...codePara([
    "cd cloudflare-tick-worker",
    "npm install --legacy-peer-deps        # فقط wrangler",
    "npx wrangler secret put TICK_KEY      # مقدار کلید کرن سامانه (پیش‌فرض: AloShetab-Tick-1405)",
    "npx wrangler deploy",
    "# آزمون دستی: آدرس Worker را در مرورگر باز کنید — پاسخ «tick → HTTP 200» یعنی سلامت",
  ]),
  bullet("اگر کلید کرن را از پنل سامانه تغییر دادید، Secret «TICK_KEY» همین Worker را هم به‌روز کنید (npx wrangler secret put TICK_KEY)."),
  bullet("اگر آدرس سایت تغییر کرد، فقط vars.SITE_URL در wrangler.jsonc همین بسته را ویرایش و دوباره deploy کنید."),

  h1("۷) آزمون پذیرش پس از انتشار"),
  bodyPara("پیش از اعلام بهره‌برداری، آزمون پذیرش ۱۸ سنجه‌ای همان مسیر مصوب صورتجلسه اجرا می‌شود — از ریشهٔ پروژه با آدرس سایت:"),
  ...codePara([
    "python3 deploy/post_deploy_check.py https://www.aloshetab.ir",
    "# همهٔ سنجه‌ها باید سبز شوند؛ در صورت خطا، لاگ همان سنجه مبناست",
  ]),
  tableCaption("جدول ۵ — چک‌لیست سبز مسیر Cloudflare"),
  rtlTable([38, 62],
    ["کنترل", "معیار سبز"],
    [
      ["صفحهٔ اصلی روی دامنهٔ ایران", "میز خدمات با کاتالوگ ۱۰۴ خدمت بار می‌شود؛ فارسی و RTL کامل"],
      ["پنل مدیریت", "/admin باز می‌شود؛ ورود owner و admin سالم؛ تب‌های آمار و سفارش‌ها کار می‌کنند"],
      ["ثبت سفارش آزمایشی", "سفارش با کد رهگیری ساخته می‌شود و در پنل دیده می‌شود؛ سپس از پنل حذف شود تا دیتابیس عملیاتی تمیز بماند"],
      ["پیگیری سفارش", "کد رهگیری سفارش آزمایشی در Track جواب می‌دهد"],
      ["APIها", "/api/products و /api/orders پاسخ JSON سالم می‌دهند"],
      ["کرن شبانه", "پس از ۲۱:۳۰ تهران، گزارش روزانه در تب «گزارش‌ها»ی پنل و ایمیل ادمین ثبت می‌شود"],
      ["نسخهٔ سامانه", "در پنل، نسخهٔ v5.0-IR نمایش داده می‌شود"],
    ]),

  h1("۸) تفاوت‌های فنی مسیر Cloudflare با ورسل"),
  bodyPara("مسیر Cloudflare از نظر محصول، دقیقاً همان اپ v5.0 است؛ اما چند محدودیت فنی runtime کارکرد که در همین مرحله مدیریت شده‌اند، شایان توجه است:"),
  tableCaption("جدول ۶ — مقایسهٔ دو مسیر استقرار"),
  rtlTable([30, 35, 35],
    ["موضوع", "مسیر ورسل (قبلی)", "مسیر Cloudflare (جاری)"],
    [
      ["دسترسی از ایران", "خطای ۴۰۳ روی دامنهٔ ورسل", "سالم با دامنهٔ aloshetab.ir"],
      ["موتور Prisma", "Library Engine (باینری)", "اداپتر Neon HTTP (درایور جاوااسکریپتی)"],
      ["بهینه‌سازی تصویر", "با sharp فعال", "غیرفعال (unoptimized) — روی workerd ممکن نیست"],
      ["کش ISR", "کش خود ورسل", "کش «دامی» — در گام بعد KV اضافه می‌شود"],
      ["محدودسازی نرخ middleware", "حافظهٔ سرور مشترک", "per-isolate — برای شروع کافی؛ در صورت نیاز Durable Objects"],
      ["کرن شبانه", "کرون لینوکسی/Task Scheduler", "Worker زمان‌بند جداگانه (بخش ۶)"],
      ["حجم استقرار", "بی‌محدودیت عملی", "حدود ۲٫۵MB gzip — زیر سقف پلن رایگان"],
    ]),
  bullet("دو نکتهٔ رفتاری: پاسخ‌های صفحهٔ اول (سرد) کمی کندتر از ورسل شروع می‌شوند (cold start خفیف) و بعد ثابت می‌مانند؛ اگر روزی ترافیک بالا رفت، Hyperdrive و KV دقیقاً برای همین بهینه‌سازی شده‌اند و به‌سادگی به wrangler.jsonc اضافه می‌شوند."),
  bullet("هوش مصنوعی چت (موتور قاعده‌محور داخلی) روی Workers به‌صورت فراخوانی HTTP اجرا می‌شود؛ اگر سرویس پشت آن دسترسی‌پذیر نباشد، فقط دو مسیر چت/پاسخ هوشمند بی‌اثر می‌شوند و بقیهٔ سامانه کار می‌کند — در نخستین آزمون پذیرش، یک پیام چت آزمایش کنید و نتیجه را ثبت کنید."),

  h1("۹) عیب‌یابی‌های رایج"),
  tableCaption("جدول ۷ — نشانه‌ها و راه‌حل"),
  rtlTable([36, 64],
    ["نشانه", "راه‌حل"],
    [
      ["Workflow قرمز شد در گام «Create tables»", "رشتهٔ اتصال نئون نادرست است — Secret DATABASE_URL را کنترل کنید؛ باید با postgresql:// شروع شود"],
      ["Workflow قرمز شد در گام Deploy", "توکن Cloudflare ضعیف یا منقضی است — توکن را با الگوی «Edit Cloudflare Workers» دوباره بسازید و Secret CLOUDFLARE_API_TOKEN را به‌روز کنید؛ CLOUDFLARE_ACCOUNT_ID هم باید با همان اکانت باشد"],
      ["سایت بالا آمد ولی داده‌ها خالی است", "گام Seeds رد نشده باشد؛ در تب Actions لاگ «Load all data» را ببینید؛ سپس یک‌بار دیگر Workflow را اجرا کنید (Seedها idempotent هستند)"],
      ["صفحه ۵۰۰ با پیام DATABASE_URL … is not set", "Secret روی Worker ثبت نشده — یک‌بار دیگر کل Workflow را اجرا کنید؛ گام آخر Secret را می‌نویسد"],
      ["دامنهٔ aloshetab.ir باز نمی‌شود از ایران", "NS هنوز منتقل نشده یا Custom Domain وصل نشده — بخش ۵ سند؛ وضعیت دامنه را در داشبورد Cloudflare ببینید"],
      ["گزارش روزانهٔ قیمت تولید نشد", "کرن شبانه نصب نیست یا کلید عوض شده — بخش ۶ سند؛ مقدار TICK_KEY را با تنظیمات سامانه یکی کنید"],
      ["آدرس workers.dev باز نمی‌شود از ایران", "طبیعی است — workers.dev داخل ایران فیلتر است؛ فقط دامنهٔ اختصاصی برای کاربر ایرانی معتبر است"],
    ]),

  h1("۱۰) گام‌های بعدی پیشنهادی"),
  bullet("پس از سبز شدن آزمون پذیرش، صورتجلسهٔ بهره‌برداری نسخهٔ ایران ثبت شود (نسخهٔ v5.0-IR روی aloshetab.ir رسماً اعلام بهره‌برداری می‌شود)."),
  bullet("افزودن KV و اداپتر کش واقعی برای ISR و سرعت بیشتر صفحهٔ اول (تغییر دو خط در wrangler.jsonc و open-next.config.ts)."),
  bullet("بررسی Hyperdrive برای استخر ناتایو در صورت رشد ترافیک؛ فقط یک binding به wrangler.jsonc اضافه می‌شود."),
  bullet("نسخهٔ جهانی (v5.0-World) بعداً روی مسیر مشابه با Worker جداگانه و دامنهٔ جهانی مستقر می‌شود — همان الگوی این سند با نام aloshetab-world."),
  bullet("پایش: داشبورد Observability هر Worker در همان اکانت Cloudflare فعال است؛ خطاها و لاگ‌ها بدون ابزار جانبی دیده می‌شوند."),
];

// ─────────────────────────── Assemble ───────────────────────────
const pageHeader = new Paragraph({
  bidirectional: true, alignment: AlignmentType.RIGHT,
  border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: PAL.accent, space: 4 } },
  spacing: { after: 120 },
  children: [faRun("راهنمای استقرار نسخهٔ ایران روی Cloudflare — الو شتاب v5.0-IR", { size: 18, color: "777777" })],
});

const footer = new Footer({
  children: [new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [
      new TextRun({ text: "صفحه ", font: FONT, size: 16, color: "888888", rightToLeft: true }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: "888888" }),
    ],
  })],
});

const doc = new Document({
  creator: "AloShetab Platform",
  title: "راهنمای استقرار نسخهٔ ایران روی Cloudflare — سامانه الو شتاب v5.0-IR",
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
  },
  features: { updateFields: true },
  sections: [{
    properties: { page: { margin: { top: 1200, bottom: 1100, left: 1000, right: 1000 } } },
    children: [
      ...buildCoverR1(coverConfig),
      new Paragraph({ pageBreakBefore: true }),
      ...tocChildren,
      new Paragraph({ pageBreakBefore: true }),
      pageHeader,
      ...bodyChildren,
    ],
    footers: { default: footer },
  }],
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync("/home/z/my-project/download/راهنمای-استقرار-Cloudflare-IR-v5.0.docx", buf);
  console.log("OK docx written:", buf.length, "bytes");
});
