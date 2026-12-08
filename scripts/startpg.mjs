import EmbeddedPostgres from 'embedded-postgres';
import fs from 'fs';

const dataDir = '/tmp/pgtest/pgdata';
if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'alo',
  password: 'alopass',
  port: 5433,
  persistent: false,
});

async function main() {
  await pg.initialise();
  await pg.start();
  await pg.createDatabase('aloshetab');
  console.log('PG_READY postgresql://alo:alopass@localhost:5433/aloshetab');
  process.on('SIGTERM', async () => { await pg.stop(); process.exit(0); });
  setInterval(() => {}, 10000);
}

main().catch((e) => { console.error('PG_FAIL', e.message); process.exit(1); });
