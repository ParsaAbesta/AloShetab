// ─── پیام ۳۰ (۱۴۰۵/۰۹/۲۹): کش سرعت — پاسخ‌های کند را سریع می‌کند ──────────
// سه لایه در برابر کندی لود (دستور مالک: «گاهی طول می‌کشد تا میز خدمات یا کالا را لود کند»):
//   ۱) کش درون-isolate با TTL — همان isolate تا TTL دیگر کوئری نمی‌زند
//   ۲) کش لبهٔ Cloudflare با s-maxage + stale-while-revalidate — درخواست‌های دیگر isolate ها از لبه پاسخ می‌گیرند
//   ۳) fallback «lastGood» — اگر DB/Neon سرد بود، آخرین پاسخ سالم بلافاصله برمی‌گردد (سایت هرگز خالی نمی‌ماند)
// امن: فقط GETهای عمومی بدون کوکی. کلید باید پارامترهای مؤثر (مثل edition) را دربر بگیرد.

type Entry = { at: number; data: unknown };

const store = new Map<string, Entry>();
const lastGood = new Map<string, unknown>();
const inflight = new Map<string, Promise<unknown>>();

export type CacheState = 'live' | 'cached' | 'lastgood';

export async function cachedJson<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<{ data: T; state: CacheState }> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && now - hit.at < ttlMs) {
    return { data: hit.data as T, state: 'cached' };
  }
  let p = inflight.get(key) as Promise<T> | undefined;
  if (!p) {
    p = loader();
    inflight.set(key, p as Promise<unknown>);
    p = p.finally(() => inflight.delete(key)) as Promise<T>;
  }
  try {
    const data = await p;
    store.set(key, { at: now, data });
    lastGood.set(key, data);
    return { data, state: 'live' };
  } catch (e) {
    const lg = lastGood.get(key);
    if (lg !== undefined) {
      return { data: lg as T, state: 'lastgood' };
    }
    throw e;
  }
}

/** هدرهای کش لبه — state=lastgood عمر کوتاه می‌گیرد تا سریع اصلاح شود */
export function cacheHeaders(state: CacheState, sMax: number, swr: number): Record<string, string> {
  const cc =
    state === 'lastgood'
      ? `public, max-age=10, stale-while-revalidate=${swr}`
      : `public, s-maxage=${sMax}, stale-while-revalidate=${swr}`;
  return {
    'Cache-Control': cc,
    'X-Cache': state === 'live' ? 'MISS' : state === 'cached' ? 'HIT' : 'LASTGOOD',
  };
}
