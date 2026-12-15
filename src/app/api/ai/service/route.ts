import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

const schema = z.object({
  query: z.string().trim().min(3).max(200),
  lang: z.enum(['fa', 'en']).default('fa'),
  edition: z.enum(['IRAN', 'WORLD']).default('IRAN'),
  contact: z.string().trim().max(30).optional().nullable(),
});

/** فیلتر خدمات غیرمجاز — فهرست کلیدواژه‌ای (فارسی/انگلیسی) */
const BANNED: RegExp[] = [
  /مواد\s*مخدر|ماری ?جوان|شیش(ه|هٔ)\b|کریستال|هروئین|اکستازی|اپیوئید|تریکا|قارچ\s*جادو|کوکائین/,
  /سلاح|اسلحه|مهمات|کلت|تفنگ|بی\s*دی\s*اس|گلوله|خشاب/,
  /هک(er)?|نفوذ\s*(غیرمجاز|به|به\s*اکانت)|دزدی\s*اکانت|کرک\s*(نرم|سایت)|بات\s*نت|ddos|فیشینگ|phishing|اسکیمر|کلاهبرداری|کید/,
  /جعل|اسناد\s*جعلی|مهر\s*جعلی|گواهی\s*جعلی|مدارک\s*جعلی|شناسنامه\s*جعلی|فکت\s*سازی|کارت\s*ملی\s*جعلی/,
  /قاچاق|سمگل|خروج\s*غیرقانونی|عبور\s*غیرمجاز|موتور\s*لنج/,
  /سقط\s*جنین|فروش\s*عضو|فروش\s*کلیه|پیوند\s*غیرمجاز|فروش\s*خون/,
  /شرط\s*بندی|قمار|کازینو|casino|سایت\s*بت|betting|poker/,
  /پورن|سکسی|جنسی|هرزه|porn|xxx|escort/,
  /تروریسم|بمب\s*ساز|انفجار|مواد\s*منفجره|نارنجک|آدم\s*ربایی|جان\s*سپاری|هیت\s*من/,
  /پول\s*شویی|حواله\s*غیرمجاز|لواباری|دورزدن\s*تحریم|نقض\s*تحریم| laundering|sanction\s*bypass/,
  /سیانور|سم\s*کشنده|بیکربنات\s*کشنده|زهر\s*خرگوش|فروش\s*سم/,
  /دستکاری\s*کیلومتر|کیلومتر\s*شمار|پلاک\s*دزدی|جریمه\s*را\s*حذف|خلاف\s*را\s*پاک/,
  /drugs|weed|cocaine|meth(amphe)?mine|opioid|weapon|gun\s*(sale|shop)|hack(ing)?\s*(service|for|into)|counterfeit|forg(e|ery)|money\s*laundering|human\s*trafficking|organ\s*(sale|trade)|hitman|bomb\s*making|fake\s*(id|passport|license)/,
];

function isBanned(text: string): boolean {
  const t = text.toLowerCase().replace(/\u200c/g, ' ').trim();
  return BANNED.some((re) => re.test(t));
}

interface AiSvc {
  nameFa: string; nameEn: string; descFa: string; descEn: string; category: string;
  baseRate: number; remoteCapable: boolean; details: { nameFa: string; price: number }[];
}

/** هوش مصنوعی: ساخت سریع خدمت درخواستی از جستجوی خالی (در صورت مجاز بودن) */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'دادهٔ نامعتبر' }, { status: 400 });
  }
  const { query, lang, edition } = parsed.data;

  // ۱) فیلتر غیرمجاز
  if (isBanned(query)) {
    return NextResponse.json({
      created: false,
      reason: 'FORBIDDEN',
      message:
        lang === 'fa'
          ? 'این درخواست مجاز نیست و ساخته نمی‌شود. فقط خدمات قانونی و حرفه‌ای در چیزی‌نی ارائه می‌شوند.'
          : 'This request is not allowed and cannot be created. ChiziNi only offers lawful professional services.',
    });
  }

  // ۲) اگر خدمت مشابه وجود دارد، همان را برگردان
  const norm = (s: string) => s.replace(/\u200c/g, ' ').replace(/\s+/g, ' ').trim();
  const existing = await db.service.findFirst({
    where: { edition, active: true, nameFa: { contains: query.trim().slice(0, 30) } },
    include: { details: { where: { active: true }, orderBy: { sortOrder: 'asc' } } },
  });
  if (existing) {
    return NextResponse.json({
      created: false,
      reason: 'EXISTS',
      serviceKey: existing.key,
      message: lang === 'fa' ? `«${existing.nameFa}» از قبل در میز خدمات موجود است.` : `"${existing.nameEn}" already exists.`,
    });
  }

  const isWorld = edition === 'WORLD';
  const cur = isWorld ? 'USD' : 'IRT';

  // v1.0.1: ساخت خدمت درخواستی قاعده‌محور — بدون وابستگی SDK خارجی؛
  // خدمت با پرچم pendingReview ساخته می‌شود تا پشتیبانی نرخ و ریز جزئیات را نهایی کند.
  {
    const title = query.trim().slice(0, 60);
    const baseRate = isWorld ? 120 : 2_500_000;
    const key = `ai-${Date.now().toString(36)}${Math.floor(Math.random() * 36).toString(36)}`;
    const svc = await db.service.create({
      data: {
        key,
        nameFa: `خدمت «${title}»`,
        nameEn: title.slice(0, 60),
        descFa: `خدمت درخواستی مشتری (${title}) — نرخ پایهٔ اولیه؛ پس از بررسی پشتیبانی نهایی می‌شود.`,
        descEn: `Requested service (${title}) — provisional base rate; finalized after support review.`,
        category: isWorld ? 'Requested Services' : 'خدمات درخواستی',
        baseRate,
        remoteCapable: true,
        isMisc: false,
        edition,
        currency: cur,
        aiGenerated: true,
        pendingReview: true,
        requestedBy: parsed.data.contact ?? null,
        sortOrder: 5000 + Math.floor(Math.random() * 4000),
        icon: 'sparkles',
      },
    });
    const detailDefs = isWorld
      ? [
          { nameFa: 'بازدید و بررسی نیاز', nameEn: 'Assessment visit', price: 10 },
          { nameFa: 'تامین تجهیزات و قطعات', nameEn: 'Equipment & parts', price: 60 },
          { nameFa: 'اجرا و راه‌اندازی', nameEn: 'Installation & setup', price: 30 },
          { nameFa: 'تست، تحویل و آموزش', nameEn: 'Testing & handover', price: 20 },
        ]
      : [
          { nameFa: 'بازدید و بررسی نیاز', nameEn: 'Assessment visit', price: 500_000 },
          { nameFa: 'تامین تجهیزات و قطعات', nameEn: 'Equipment & parts', price: 1_200_000 },
          { nameFa: 'اجرا و راه‌اندازی', nameEn: 'Installation & setup', price: 800_000 },
          { nameFa: 'تست، تحویل و آموزش', nameEn: 'Testing & handover', price: 400_000 },
        ];
    let di = 0;
    const outDetails: { id: string; nameFa: string; price: number }[] = [];
    for (const d of detailDefs) {
      const row = await db.serviceDetail.create({
        data: { serviceId: svc.id, nameFa: d.nameFa, nameEn: d.nameEn, price: d.price, sortOrder: di++ },
      });
      outDetails.push({ id: row.id, nameFa: row.nameFa, price: row.price });
    }
    await logActivity('SYSTEM', `خدمت درخواستی قاعده‌محور ساخته شد (${edition})`, `«${svc.nameFa}» | درخواست: ${query.slice(0, 120)}`);
    return NextResponse.json({
      created: true,
      service: {
        key: svc.key, nameFa: svc.nameFa, nameEn: svc.nameEn, descFa: svc.descFa, descEn: svc.descEn,
        baseRate: svc.baseRate, remoteCapable: svc.remoteCapable, isMisc: false, category: svc.category,
        percentValue: null, edition, currency: cur, aiGenerated: true, pendingReview: true,
        details: outDetails,
      },
      message:
        lang === 'fa'
          ? `«${svc.nameFa}» ساخته شد و همین حالا در میز خدمات موجود است؛ پشتیبانی نیز آن را بررسی می‌کند.`
          : `"${svc.nameEn}" has been created and is now available; support will review it as well.`,
    });
  }
}
