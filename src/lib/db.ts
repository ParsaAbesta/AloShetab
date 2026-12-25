// ─── ChiziNi — لایهٔ اتصال دیتابیس (Prisma) ─────────────────────────────
// دو محیط اجرا:
//   ۱) Node (توسعهٔ محلی با SQLite / ورسل با Postgres) → موتور پیش‌فرض Prisma
//   ۲) Cloudflare Workers (نسخهٔ ایران) → اداپتر Neon (Pool با WebSocket)
//      «@prisma/adapter-neon» + «@neondatabase/serverless» — چون موتور باینری Rust
//      روی workerd اجرا نمی‌شود، در این محیط حتماً اداپتر استفاده می‌شود.
// v0.2b — ساخت «تنبل»: کلاینت فقط روی نخستین فراخوانی واقعی (داخل بافت یک درخواست)
// ساخته می‌شود، نه در زمان بارگذاری ماژول؛ چون getCloudflareContext() روی workerd
// پیش از ورود به بافت درخواست در دسترس نیست و مقدار DATABASE_URL را نمی‌بیند.
// v0.2c — «اول اداپتر»: تا زمانی که رشتهٔ اتصال پیدا شود (بافت ابری یا متغیر محیطی)
// از اداپتر Neon استفاده می‌شود؛ تشخیص محیط (isWorkers) فقط برای پیام خطای روشن
// باقی مانده است.
// v0.2d — رفع خطای «No database host or connection string was set …»:
//   در «@prisma/adapter-neon@6.19.3» کلاس PrismaNeon یک SqlDriverAdapterFactory است
//   که «پیکربندی Pool» می‌گیرد ({ connectionString }) و خودش در connect() یک
//   Pool از درایور Neon می‌سازد. الگوی قدیمی «new PrismaNeon(neon(url))» (که در
//   اداپترهای 5.x درست بود) تابعِ کوئریِ HTTP را به‌عنوان پیکربندی می‌داد؛ نتیجه
//   Pool بدون host/user/database می‌شد و در نخستین کوئری دقیقاً همین خطا پرتاب
//   می‌شد: «… (host: localhost, user: undefined, db: undefined, password: null)».
//   الگوی درست (مطابق مستندات Prisma برای Workers + Neon):
//     const adapter = new PrismaNeon({ connectionString: url });
//   Pool بر پایهٔ WebSocket است → پشتیبانی کامل از $transaction (۴ مسیر پرداخت/ادمین)
//   و درایور در workerd خودش WebSocket سراسری را پیدا می‌کند (fallback هم دارد).
import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { getCloudflareContext } from '@opennextjs/cloudflare';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function isWorkers(): boolean {
  // workerd در navigator.userAgent مقدار ثابت «Cloudflare-Workers» می‌گذارد
  return typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';
}

function resolveNeonUrl(): string | undefined {
  // ۱) بافت ابری Worker (Secretها) — فقط داخل بافت درخواست معتبر است
  try {
    const env = getCloudflareContext().env as Record<string, string | undefined>;
    if (env?.DATABASE_URL) return env.DATABASE_URL;
  } catch {
    // خارج از بافت درخواست — به متغیر محیطی برمی‌گردیم
  }
  // ۲) متغیر محیطی (Workers با سازگاری Node / Vercel / توسعهٔ محلی)
  return process.env.DATABASE_URL;
}

function createClient(): PrismaClient {
  // ۱) اگر رشتهٔ اتصال هست (از هر منبعی) → اداپتر Neon (Pool/WebSocket، با پشتیبانی تراکنش)
  const url = resolveNeonUrl();
  if (url) {
    const adapter = new PrismaNeon({ connectionString: url });
    return new PrismaClient({ adapter } as unknown as ConstructorParameters<typeof PrismaClient>[0]);
  }
  // ۲) در Workers بدون رشتهٔ اتصال، خطای روشن بده (نه اتصال پیش‌فرض به localhost)
  if (isWorkers() || typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== 'undefined') {
    throw new Error('DATABASE_URL secret on the Worker is not set (wrangler secret put DATABASE_URL)');
  }
  // ۳) توسعهٔ محلی بدون DATABASE_URL → SQLite پیش‌فرض
  return new PrismaClient({
    log: ['query'],
  });
}

// ─── v0.3 (پیام ۴۰b) — لایهٔ مقاوم‌سازی اتصال ────────────────────────────────
// در محیط Cloudflare Workers + اداپتر Neon (Pool/WebSocket) بخشی از اتصال‌های
// تازه در هندشیک WebSocket رد می‌شود؛ نتیجه در مرورگر «خطای تصادفی» است: همان
// درخواست گاهی 200 و گاهی 500 (1101) می‌شود — بی‌آنکه دادهٔ خرابی وجود داشته باشد.
// درمان استاندارد: هر کوئریِ مدل فقط برای خطاهای «گذرا/حمل‌ونقل» تا ۲ بار دیگر
// با تأخیر کوتاه تکرار می‌شود؛ خطاهای منطقی (اعتبارسنجی/یافتن‌نشدن/یکتایی) هرگز.
function isTransientConnError(e: unknown): boolean {
  const code = (e as { code?: unknown })?.code;
  if (typeof code === 'string' && /^P(1001|1002|1008|1017|2024)$/.test(code)) return true;
  const msg = e instanceof Error ? e.message : String(e);
  return /network error|non-200 status|WebSocket|fetch failed|handshake|connection (refused|closed|terminated|reset|error|timed)|ECONNRESET|ECONNREFUSED|ETIMEDOUT|Cannot reach the database server|total deconnection time|terminated unexpectedly|elapsed time exceeded|Failed to connect|connection pool|perform I\/O|different request|runtime canceled|had hung/i.test(msg);
}

function retryClient(base: PrismaClient): PrismaClient {
  const RETRIES = 2;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          for (let attempt = 0; ; attempt += 1) {
            try {
              return await query(args);
            } catch (e) {
              if (attempt >= RETRIES || !isTransientConnError(e)) throw e;
              await sleep(150 * (attempt + 1));
            }
          }
        },
      },
    },
  }) as unknown as PrismaClient;
}

// ─── v0.4 (پیام ۴۰b) — کلاینت در سطح درخواست ────────────────────────────────
// کش سراسریِ globalThis با اداپتر Neon روی Workers درست کار نمی‌کند: سوکت‌های
// WebSocketِ Pool به «context همان درخواستِ سازنده» گره خورده‌اند؛ درخواست بعدی که
// از همین کلاینتِ کش‌شده استفاده کند دقیقاً این خطاها را می‌دهد (در لاگ ورکر تأیید شد):
//   • «Cannot perform I/O on behalf of a different request» (خطای 1101 گذرا)
//   • درخواست‌های hangشده که ران‌تایم آن‌ها را cancel می‌کند
// درمان: context شیءِ یکتای هر درخواست است (AsyncLocalStorage در ورکر) → WeakMap
// بر همان شیء = کلاینتِ یکتای هر درخواست؛ سوکت‌ها همیشه در context خودِ درخواست.
const prismaByRequestCtx = new WeakMap<object, PrismaClient>();

function getDb(): PrismaClient {
  try {
    const ctx = getCloudflareContext() as unknown as object;
    if (ctx && typeof ctx === 'object') {
      let c = prismaByRequestCtx.get(ctx);
      if (!c) {
        c = retryClient(createClient());
        prismaByRequestCtx.set(ctx, c);
      }
      return c;
    }
  } catch {
    // خارج از بافت درخواست (بوت‌استراپ محلی/تست) → کش سراسری همان روش قدیمی
  }
  if (!globalForPrisma.prisma) globalForPrisma.prisma = retryClient(createClient());
  return globalForPrisma.prisma;
}

// Proxy: هر دسترسی به `db.X` در لحظهٔ استفاده کلاینت را (در صورت نبود) می‌سازد —
// نخستین دسترسی همیشه داخل یک درخواست رخ می‌دهد، پس بافت ابری و Secretها موجودند.
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target: unknown, prop: string | symbol) {
    const real = getDb() as unknown as Record<string | symbol, unknown>;
    const value = real[prop];
    return typeof value === 'function'
      ? (value as (...args: unknown[]) => unknown).bind(real)
      : value;
  },
}) as PrismaClient;
