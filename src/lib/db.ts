// ─── AloShetab — لایهٔ اتصال دیتابیس (Prisma) ─────────────────────────────
// دو محیط اجرا:
//   ۱) Node (توسعهٔ محلی با SQLite / ورسل با Postgres) → موتور پیش‌فرض Prisma
//   ۲) Cloudflare Workers (نسخهٔ ایران) → اداپتر Neon با درایور HTTP
//      «@prisma/adapter-neon» + «@neondatabase/serverless» — چون موتور باینری Rust
//      روی workerd اجرا نمی‌شود، در این محیط حتماً اداپتر استفاده می‌شود.
// v0.2b — ساخت «تنبل»: کلاینت فقط روی نخستین فراخوانی واقعی (داخل بافت یک درخواست)
// ساخته می‌شود، نه در زمان بارگذاری ماژول؛ چون getCloudflareContext() روی workerd
// پیش از ورود به بافت درخواست در دسترس نیست و مقدار DATABASE_URL را نمی‌بیند.
// v0.2c — «اول اداپتر»: تا زمانی که رشتهٔ اتصال پیدا شود (بافت ابری یا متغیر محیطی)
// از اداپتر Neon استفاده می‌شود؛ تشخیص محیط (isWorkers) فقط برای پیام خطای روشن
// باقی مانده است — چون در برخی نسخه‌های workerd/OpenNext مقدار navigator.userAgent
// دقیقاً «Cloudflare-Workers» نیست و شاخهٔ Node بدون DATABASE_URL به localhost می‌خورد.
import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { neon } from '@neondatabase/serverless';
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
  // ۱) اگر رشتهٔ اتصال هست (از هر منبعی) → اداپتر Neon — در Workers و Node هر دو درست است
  const url = resolveNeonUrl();
  if (url) {
    const adapter = new PrismaNeon(neon(url));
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

function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) globalForPrisma.prisma = createClient();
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
