'use client';

// ─── سفارش‌گیر (SG) v0.2 — تابلوهای SVG اختصاصی سفارش‌گیر ────────────────────
// همان زبان بصری artwork.tsx (استروک سفید + تأکید طلایی #F5B841، گرادیان سبز برند)
// اما با موضوعات جدید خدمات سفارش‌گیر. موضوعات مشترک (لپ‌تاپ، دوربین، شبکه و…)
// به ArtTile نسخهٔ اصلی ارجاع می‌شود تا دو منبع حقیقت نسازیم.
import type { CSSProperties } from 'react';
import { ArtTile, type ArtSubject } from './artwork';

export type SgSubject =
  | 'clipboard' | 'solar' | 'printer' | 'barcode' | 'laser' | 'web' | 'doc'
  | 'phone' | 'intercom' | 'antenna' | 'music' | 'tattoo' | 'users'
  | 'carparts' | 'goods' | 'world';

/** موضوعات مشترک با artwork.tsx — بدون بازترسیم */
const SHARED: Record<string, ArtSubject> = {
  laptop: 'laptop',
  cctv: 'cctv',
  network: 'network',
  tv: 'tv',
  fridge: 'fridge',
  ac: 'ac',
  boiler: 'boiler',
  car: 'car',
  marketing: 'marketing',
};

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const G = { ...S, stroke: '#F5B841' };

const SG_SCENES: Record<SgSubject, React.ReactNode> = {
  clipboard: (<><rect {...S} x="5" y="4" width="14" height="19" rx="2" /><path {...S} d="M9 4a3 3 0 0 1 6 0M9 11h8M9 15h5" /><path {...G} d="M9 19h6" /></>),
  solar: (<><circle {...S} cx="12" cy="13" r="2.5" /><path {...S} d="M12 3v3M12 20v3M3 13h3M18 13h3M5.5 6.5l2 2M16.5 17.5l2 2M18.5 6.5l-2 2M7.5 17.5l-2 2" /><path {...G} d="M12 8.5v-2" /></>),
  printer: (<><path {...S} d="M7 9V4h10v5" /><rect {...S} x="4" y="9" width="18" height="8" rx="2" /><path {...S} d="M8 14h8v7H8z" /><path {...G} d="M17 12h.01M10 17h4" /></>),
  barcode: (<><path {...S} d="M3 6V4h3M21 6V4h-3M3 20v2h3M21 20v2h-3" /><path {...S} d="M7 8v10M10 8v10M13 8v10M17 8v6M17 16v2M20 8v4M20 14v4" /><path {...G} d="M12 8v10" /></>),
  laser: (<><path {...S} d="M4 21 14 11" /><path {...S} d="M3 13l4-4 3 3-4 4-3-3z" /><path {...G} d="M16 9l2-2M19 6l2-2M20 12l2-2M15 5l2-2" /></>),
  web: (<><circle {...S} cx="12" cy="12" r="9" /><path {...S} d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /><path {...G} d="M9 6l6 12" /></>),
  doc: (<><path {...S} d="M7 3h7l4 4v14a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 21V4.5A1.5 1.5 0 0 1 7.5 3z" /><path {...S} d="M14 3v4h4M9 12h6M9 15.5h6M9 19h3" /><path {...G} d="M4 7v14" /></>),
  phone: (<><rect {...S} x="7" y="3" width="10" height="18" rx="2.5" /><path {...S} d="M10 21v-1.5h4V21" /><path {...G} d="M10.5 6.5h3" /></>),
  intercom: (<><rect {...S} x="4" y="5" width="16" height="14" rx="2" /><path {...S} d="M8 22v-3M16 22v-3" /><circle {...S} cx="12" cy="12" r="3" /><path {...G} d="M12 8V6" /></>),
  antenna: (<><path {...S} d="M12 12v10" /><path {...S} d="M8 22h8" /><circle {...S} cx="12" cy="10" r="2" /><path {...S} d="M7.5 5.5a6.5 6.5 0 0 1 9 0M5 3a10 10 0 0 1 14 0" /><path {...G} d="M12 12v2" /></>),
  music: (<><path {...S} d="M9 18V5l10-2v13" /><circle {...S} cx="6.5" cy="18" r="2.5" /><circle {...S} cx="16.5" cy="16" r="2.5" /><path {...G} d="M9 8l10-2" /></>),
  tattoo: (<><path {...S} d="M12 21c-4.5-3.5-8-6.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 3.5c0 3.7-3.5 7-8 10.5z" /><path {...G} d="M9 10.5l3 3 3-3M12 13.5v3" /></>),
  users: (<><circle {...S} cx="8" cy="8" r="3" /><path {...S} d="M2.5 20a5.5 5.5 0 0 1 11 0" /><circle {...S} cx="17" cy="9.5" r="2.5" /><path {...S} d="M14.5 20a5 5 0 0 1 7-4.6" /><path {...G} d="M17 4v1.5" /></>),
  carparts: (<><circle {...S} cx="12" cy="13" r="6" /><circle {...S} cx="12" cy="13" r="2" /><path {...S} d="M12 4v3M12 19v3M3 13h3M18 13h3M6 7l2 2M16 17l2 2M18 7l-2 2M8 17l-2 2" /><path {...G} d="M12 8.5v1.5" /></>),
  goods: (<><path {...S} d="M5 8h14l-1.5 13h-11L5 8z" /><path {...S} d="M9 11V6a3 3 0 0 1 6 0v5" /><path {...G} d="M12 12.5l1.2 2.4 2.6.4-1.9 1.8.4 2.6-2.3-1.2-2.3 1.2.4-2.6-1.9-1.8 2.6-.4 1.2-2.4z" /></>),
  world: (<><circle {...S} cx="12" cy="12" r="9" /><ellipse {...S} cx="12" cy="12" rx="4" ry="9" /><path {...S} d="M3.5 9h17M3.5 15h17" /><path {...G} d="M12 3v0M12 21v0" /></>),
};

/** تایل هنری سفارش‌گیر — موضوعات جدید یا ارجاع به تابلوی مشترک برند */
export function SgArtTile({ subject, className, style }: { subject: string; className?: string; style?: CSSProperties }) {
  if (subject in SHARED) return <ArtTile subject={SHARED[subject]} className={className} style={style} />;
  const scene = SG_SCENES[subject as SgSubject] ?? SG_SCENES.goods;
  return (
    <span
      aria-hidden
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-emerald-700 via-teal-800 to-emerald-950 text-white shadow-inner ${className ?? ''}`}
      style={style}
    >
      <span className="pointer-events-none absolute -left-4 -top-4 h-16 w-16 rounded-full bg-[#F5B841]/20 blur-xl" />
      <svg viewBox="0 0 26 26" className="relative h-[62%] w-[62%]" role="img" aria-hidden>
        {scene}
      </svg>
    </span>
  );
}
