// Dry-run of aloshetab-seed-neon.yml (GitHub Actions) on a local Postgres 18
// Steps 1:1 with the workflow: db push -> 6 seeds -> VERSION upsert -> evidence
import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';

const DB = 'postgresql://alo:alopass@localhost:5433/aloshetab';
process.env.DATABASE_URL = DB;
const env = { ...process.env, DATABASE_URL: DB };

function run(cmd) {
  console.log(`\n$ ${cmd}`);
  execSync(cmd, { env, stdio: 'inherit', cwd: '/tmp/alosim' });
}

const t0 = Date.now();
try {
  // Step 1: prisma generate (client for postgres schema)
  run('npx prisma generate --schema prisma/schema.postgres.prisma');
  // Step 2: push schema to Postgres (workflow step "Push schema to Neon")
  run('npx prisma db push --schema prisma/schema.postgres.prisma --accept-data-loss --skip-generate');
  // Step 3: all seeds (workflow step "Run all seeds")
  for (const s of ['seed104', 'seed_v2', 'seed_p11', 'seed_p13', 'seed_p14', 'seed_p14_contacts']) {
    run(`node scripts/${s}.mjs`);
  }
  // Step 4: VERSION upsert (workflow step "Apply v5.0 version setting")
  const p = new PrismaClient();
  await p.setting.upsert({ where: { key: 'VERSION' }, update: { value: 'v5.0-IR' }, create: { key: 'VERSION', value: 'v5.0-IR' } });
  console.log('VERSION = v5.0-IR applied');

  // Evidence: row counts of key tables
  const counts = {};
  for (const t of ['service', 'serviceDetail', 'product', 'warehouse', 'store', 'part', 'setting', 'worker', 'user']) {
    try { counts[t] = await p.$queryRawUnsafe(`SELECT count(*)::int AS c FROM "${t}"`); }
    catch (e) { counts[t] = 'n/a'; }
  }
  console.log('\n=== ROW COUNTS ===');
  for (const [k, v] of Object.entries(counts)) {
    const c = Array.isArray(v) ? v[0].c : v;
    console.log(`${k}: ${c}`);
  }
  const ver = await p.setting.findUnique({ where: { key: 'VERSION' } });
  console.log(`VERSION setting: ${ver?.value}`);
  await p.$disconnect();
  console.log(`\nDRY-RUN OK in ${Math.round((Date.now() - t0) / 1000)}s`);
} catch (e) {
  console.error('\nDRY-RUN FAILED:', e.message);
  process.exit(1);
}
