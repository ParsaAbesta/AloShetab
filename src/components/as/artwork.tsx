'use client';

// ─── پیام ۲۷ (v11): هنر بصری الوشتاب — آیکون‌های طراحی‌شده + واترمارک واکنش‌گرا ───
// هر خدمت/کالا با یک تابلوی SVG اختصاصی (رنگ برند: سبز #177A67 → طلایی #F5B841) نمایش داده می‌شود:
//  • ArtTile — تایل کوچک با گرادیان برند، برای کارت‌ها و سربرگ‌ها
//  • ArtWatermark — همان تابلو در اندازهٔ بزرگ و کم‌رنگ، پشت فرم ثبت سفارش (aria-hidden)
// همهٔ ترسیم‌ها stroke-based و RTL-بی‌طرف هستند؛ هیچ تصویر باینری اضافه نمی‌آید.

import type { CSSProperties } from 'react';

export type ArtSubject =
  | 'edu' | 'estate' | 'biz' | 'build' | 'plumb' | 'clean' | 'truck' | 'car' | 'health' | 'beauty'
  | 'digital' | 'home' | 'camera' | 'pet' | 'translate' | 'travel' | 'fitness' | 'chef'
  | 'marketing' | 'tailor'
  | 'laptop' | 'monitor' | 'mouse' | 'fridge' | 'washer' | 'tv' | 'ac' | 'heater' | 'tools'
  | 'appliance' | 'boiler' | 'network' | 'cctv'
  | 'brand';

/** نگاشت دستهٔ خدمت → تابلو */
export function subjectForService(category: string, subcategory?: string): ArtSubject {
  const c = category || '';
  if (c.includes('آموزش')) return 'edu';
  if (c.includes('املاک') || subcategory?.includes('املاک')) return 'estate';
  if (c.includes('کسب‌وکار')) {
    if (subcategory?.includes('ترجمه') || subcategory?.includes('اداری')) return 'translate';
    if (subcategory?.includes('فروش') || subcategory?.includes('بازاریابی')) return 'marketing';
    return 'biz';
  }
  if (c.includes('ساختمان')) return 'build';
  if (c.includes('تاسیسات')) return 'plumb';
  if (c.includes('نظافت')) return 'clean';
  if (c.includes('حمل') || subcategory?.includes('اسباب')) return 'truck';
  if (c.includes('خودرو')) return 'car';
  if (c.includes('سلامت')) return 'health';
  if (c.includes('زیبایی')) return 'beauty';
  if (c.includes('دیجیتال')) return 'digital';
  if (subcategory?.includes('مجالس') || subcategory?.includes('عکاسی')) return 'camera';
  if (subcategory?.includes('آشپزی')) return 'chef';
  if (subcategory?.includes('باغبانی')) return 'home';
  if (c.includes('خانه')) return 'home';
  if (c.includes('حیوانات')) return 'pet';
  if (subcategory?.includes('سفر') || c.includes('سفر')) return 'travel';
  if (subcategory?.includes('ورزش') || subcategory?.includes('تندرستی')) return 'fitness';
  if (subcategory?.includes('روزمره')) return 'tailor';
  return 'brand';
}

/** نگاشت دستهٔ کالا → تابلو */
export function subjectForProduct(category: string, key?: string): ArtSubject {
  const c = category || '';
  if (c.includes('لپ')) return 'laptop';
  if (c.includes('مانیتور')) return 'monitor';
  if (c.includes('ماوس') || c.includes('موس')) return 'mouse';
  if (c.includes('یخچال')) return 'fridge';
  if (c.includes('لباسشویی')) return 'washer';
  if (c.includes('تلویزیون')) return 'tv';
  if (c.includes('کولر')) return 'ac';
  if (c.includes('بخاری')) return 'heater';
  if (c.includes('ابزار')) return 'tools';
  if (c.includes('تاسیسات') || c.includes('گرمایش')) return 'boiler';
  if (c.includes('دیجیتال') || c.includes('شبکه')) return 'network';
  if (c.includes('لوازم خانگی')) return 'appliance';
  if (key?.startsWith('cctv') || key === 'nvr' || key === 'smartlock' || key === 'smartbulb' || key === 'router' || key === 'switch') return 'cctv';
  return 'brand';
}

// ─── ترسیم موضوعات (stroke سفید + تاکید طلایی) ──────────────────────────────
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const G = { ...S, stroke: '#F5B841' };

const SCENES: Record<ArtSubject, React.ReactNode> = {
  brand: (<><path {...S} d="M13 3 6 14h5l-1 7 8-11h-5l2-7z" /><path {...G} d="M4 24c3-2.5 6-2.5 9 0s6 2.5 9 0" /></>),
  edu: (<><path {...S} d="M3 10 14 5l11 5-11 5-11-5z" /><path {...S} d="M7 12.5V18c0 1.7 3.1 3.5 7 3.5s7-1.8 7-3.5v-5.5" /><path {...G} d="M22 11v6" /></>),
  estate: (<><path {...S} d="M4 25V10l10-5 10 5v15" /><path {...S} d="M10 25v-7h8v7" /><path {...S} d="M10 13h2M16 13h2M2 25h24" /><path {...G} d="M14 5V3" /></>),
  biz: (<><rect {...S} x="3" y="8" width="18" height="13" rx="2" /><path {...S} d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /><path {...G} d="M17 15h5M19.5 12.5l2.5 2.5-2.5 2.5" /></>),
  build: (<><path {...S} d="M3 25V9h6v16M9 25V13h7v12M16 25V6h6v19" /><path {...S} d="M2 25h21" /><path {...G} d="M12 16h2M19 10h1M19 14h1" /></>),
  plumb: (<><path {...S} d="M14 20 6 12a3 3 0 0 1 0-4l2-2a3 3 0 0 1 4 0l8 8" /><path {...S} d="M14 20l6 6a2.5 2.5 0 0 0 4-3l-6-6" /><path {...G} d="M20 5c2 2 2 5 0 7M23 3c3 3 3 8 0 11" /></>),
  clean: (<><path {...S} d="M8 25V13a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v12" /><path {...S} d="M8 25h8M12 11V8M12 8h5l3-4" /><circle {...G} cx="22" cy="10" r="1.6" /><circle {...G} cx="25" cy="15" r="1.2" /><circle {...G} cx="20" cy="18" r="1" /></>),
  truck: (<><path {...S} d="M2 19V8h13v11M15 11h5l4 4v4h-9" /><circle {...S} cx="7" cy="22" r="2.2" /><circle {...S} cx="19" cy="22" r="2.2" /><path {...S} d="M9.2 22h7.6" /><path {...G} d="M5 12h5M5 15h3" /></>),
  car: (<><path {...S} d="M4 17l2-6a2 2 0 0 1 1.9-1.4h8.2A2 2 0 0 1 18 11l2 6" /><path {...S} d="M3 17h18v4h-2M5 21H3v-4" /><circle {...S} cx="7.5" cy="21" r="2" /><circle {...S} cx="16.5" cy="21" r="2" /><path {...G} d="M10 12h4" /></>),
  health: (<><path {...S} d="M12 24S3 18 3 11.5A5.5 5.5 0 0 1 12 7a5.5 5.5 0 0 1 9 4.5c0 1-.3 2-.7 2.9" /><path {...G} d="M2 16h5l2-4 3 7 2-3h8" /></>),
  beauty: (<><path {...S} d="M12 4c1.5 3 1.5 5.5 0 8-1.5-2.5-1.5-5 0-8zM7.5 7.5c3 1 4.7 2.8 5.5 5.5-2.8-.6-4.6-2.4-5.5-5.5zM16.5 7.5c-3 1-4.7 2.8-5.5 5.5 2.8-.6 4.6-2.4 5.5-5.5z" /><path {...G} d="M6 20c4 2 8 2 12 0" /></>),
  digital: (<><rect {...S} x="3" y="5" width="18" height="12" rx="2" /><path {...S} d="M9 21h6M12 17v4" /><path {...G} d="M8 9l2.5 2L8 13M13 13h3" /></>),
  home: (<><path {...S} d="M4 12 13 5l9 7" /><path {...S} d="M6 11v11h14V11" /><path {...S} d="M10 22v-6h6v6" /><path {...G} d="M13 5V3" /></>),
  camera: (<><rect {...S} x="3" y="8" width="18" height="13" rx="2.5" /><circle {...S} cx="12" cy="14.5" r="3.5" /><path {...S} d="M8 8l1.5-2.5h5L16 8" /><path {...G} d="M17.5 11.5h.01" /></>),
  pet: (<><circle {...S} cx="7" cy="9" r="2" /><circle {...S} cx="12" cy="6.5" r="2" /><circle {...S} cx="17" cy="9" r="2" /><path {...S} d="M12 12c-3.5 0-6 2.6-6 5.5 0 2 1.5 3.5 3.2 3.5 1.2 0 1.9-.6 2.8-.6s1.6.6 2.8.6c1.7 0 3.2-1.5 3.2-3.5 0-2.9-2.5-5.5-6-5.5z" /><path {...G} d="M12 19.5h.01" /></>),
  translate: (<><circle {...S} cx="12" cy="12" r="9" /><path {...S} d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /><path {...G} d="M17 17l2.5 5M19.5 17 17 22M17.6 20h3.8" /></>),
  travel: (<><path {...S} d="M10.5 13 3 11l1-2 6.5 1 4-6 2.5.5-2.5 6.5 6 1.5-1 2-6-1-3 6-2.5-.5 2.5-6z" /><path {...G} d="M4 24h6M14 24h6" /></>),
  fitness: (<><path {...S} d="M3 12h3M18 12h3" /><rect {...S} x="6" y="6" width="3" height="12" rx="1" /><rect {...S} x="15" y="6" width="3" height="12" rx="1" /><path {...S} d="M9 12h6" /><path {...G} d="M5 22c4-1.5 10-1.5 14 0" /></>),
  chef: (<><path {...S} d="M7 13a4 4 0 1 1 1-7.9A4.5 4.5 0 0 1 12 3a4.5 4.5 0 0 1 4 2.1A4 4 0 1 1 17 13" /><path {...S} d="M7 13h10v3H7zM8 16v6M16 16v6M12 16v6" /><path {...G} d="M9 8.5h6" /></>),
  marketing: (<><path {...S} d="M4 13V9h5l8-5v15l-8-5H4z" /><path {...G} d="M20 8c1.6 2 1.6 5 0 7M7 13v6" /></>),
  tailor: (<><path {...S} d="M9 4 4 7l2.5 4L9 9.5V21h6V9.5l2.5 1.5L20 7l-5-3a3 3 0 0 1-6 0z" /><path {...G} d="M10 13h4" /></>),
  laptop: (<><rect {...S} x="4" y="5" width="16" height="11" rx="1.5" /><path {...S} d="M2 19h20l-1.5 2.5h-17L2 19z" /><path {...G} d="M8 9h4M8 12h6" /></>),
  monitor: (<><rect {...S} x="3" y="4" width="18" height="13" rx="2" /><path {...S} d="M9 21h6M12 17v4" /><path {...G} d="M6 8l2 2-2 2" /></>),
  mouse: (<><rect {...S} x="7" y="3" width="10" height="18" rx="5" /><path {...S} d="M12 3v6M7 9h10" /><path {...G} d="M12 6.5h.01" /></>),
  fridge: (<><rect {...S} x="6" y="3" width="12" height="19" rx="2" /><path {...S} d="M6 10h12M9 6v2M9 13v3" /><path {...G} d="M15 6.5h.01M15 13.5h.01" /></>),
  washer: (<><rect {...S} x="4" y="3" width="16" height="19" rx="2" /><circle {...S} cx="12" cy="14" r="4.5" /><path {...G} d="M8 14c1.5 1.5 3 1.5 4.5 0s3-1.5 4.5 0" /><path {...S} d="M7 6h2M13 6h4" /></>),
  tv: (<><rect {...S} x="3" y="5" width="18" height="12" rx="2" /><path {...S} d="M9 21h6M12 17v4" /><path {...G} d="M12 8l2.5 3L12 14l-2.5-3L12 8z" /></>),
  ac: (<><rect {...S} x="3" y="5" width="18" height="7" rx="2" /><path {...S} d="M6 9h12" /><path {...G} d="M8 16c0 1.5-1.5 1.5-1.5 3M12 16c0 1.5-1.5 1.5-1.5 3M16 16c0 1.5-1.5 1.5-1.5 3" /></>),
  heater: (<><rect {...S} x="6" y="4" width="12" height="17" rx="2" /><circle {...S} cx="12" cy="11" r="3" /><path {...S} d="M12 14v5M9 21h6" /><path {...G} d="M12 9.5c.8.6.8 1.4 0 2" /></>),
  tools: (<><path {...S} d="M14.5 6.5a4 4 0 0 0-5.6 4.9L3 17.3V21h3.7l5.9-5.9a4 4 0 0 0 4.9-5.6L14.6 12l-2.6-2.6 2.5-2.9z" /><path {...G} d="M4 24h0" /></>),
  appliance: (<><path {...S} d="M7 4h10a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" /><path {...S} d="M5 9h14M9 12v3" /><path {...G} d="M14 13.5h.01M14 16.5h.01" /></>),
  boiler: (<><rect {...S} x="7" y="3" width="10" height="15" rx="3" /><path {...S} d="M10 18v4M14 18v4M9 6.5h6" /><path {...G} d="M12 9c1.2 1 1.2 2.5 0 3.5s-1.2 2.5 0 3.5" /></>),
  network: (<><circle {...S} cx="12" cy="5" r="2.2" /><circle {...S} cx="5" cy="18" r="2.2" /><circle {...S} cx="19" cy="18" r="2.2" /><path {...S} d="M12 7.2v4.3M10.8 13.5 6.5 16.3M13.2 13.5l4.3 2.8" /><path {...G} d="M12 11.5h.01" /></>),
  cctv: (<><path {...S} d="M3 7l13-3 1.5 5.5L5 12.5 3 7z" /><path {...S} d="M5.5 12.5 7 18M7 18h4M17.5 6l3-1.5M12 24v0" /><path {...G} d="M20 14c2 1.5 2 4.5 0 6M22.5 12c3 2.5 3 7.5 0 10" /></>),
};

/** تایل هنری برند — گرادیان سبز → طلایی و تابلوی سفید */
export function ArtTile({ subject, className, style }: { subject: ArtSubject; className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-emerald-700 via-teal-800 to-emerald-950 text-white shadow-inner ${className ?? ''}`}
      style={style}
    >
      <span className="pointer-events-none absolute -left-4 -top-4 h-16 w-16 rounded-full bg-[#F5B841]/20 blur-xl" />
      <svg viewBox="0 0 26 26" className="relative h-[62%] w-[62%]" role="img">
        {SCENES[subject] ?? SCENES.brand}
      </svg>
    </span>
  );
}

/** واترمارک بزرگ و کم‌رنگ — پشت فرم ثبت سفارش؛ غیرتعاملی و برای صفحه‌خوان‌ها پنهان */
export function ArtWatermark({ subject, className }: { subject: ArtSubject; className?: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-x-0 bottom-0 top-auto flex items-end justify-center overflow-hidden text-emerald-900/90 ${className ?? ''}`}
      style={{ maskImage: 'linear-gradient(to top, rgba(0,0,0,.9), transparent 92%)', WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,.9), transparent 92%)' }}
    >
      <svg viewBox="0 0 26 26" className="h-full w-auto max-w-[70%] opacity-[0.07]">
        {SCENES[subject] ?? SCENES.brand}
      </svg>
    </span>
  );
}
