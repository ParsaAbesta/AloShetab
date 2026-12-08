// ─── پیام ۲۷ (بازسازی): لایهٔ اتصال دیتابیس — عیناً طبق قالب مرحلهٔ «Apply Cloudflare adaptation»
// در .github/workflows/aloshetab-deploy-cloudflare.yml (خطوط EOF_DB) تا CI و مخزن یکسان بمانند.
//  دو محیط اجرا:
//   ۱) Node (توسعهٔ محلی با SQLite / ورسل با Postgres) → موتور پیش‌فرض Prisma
//   ۲) Cloudflare Workers (نسخهٔ ایران) → اداپتر Neon با درایور HTTP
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
  try {
    const env = getCloudflareContext().env as Record<string, string | undefined>;
    return env?.DATABASE_URL ?? process.env.DATABASE_URL;
  } catch {
    return process.env.DATABASE_URL;
  }
}

function createClient(): PrismaClient {
  if (isWorkers()) {
    const url = resolveNeonUrl();
    if (!url) throw new Error('DATABASE_URL secret on the Worker is not set (wrangler secret put DATABASE_URL)');
    const adapter = new PrismaNeon(neon(url));
    return new PrismaClient({ adapter } as unknown as ConstructorParameters<typeof PrismaClient>[0]);
  }
  return new PrismaClient({
    log: ['query'],
  });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
