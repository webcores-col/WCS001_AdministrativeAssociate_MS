/* eslint-disable @typescript-eslint/no-require-imports, no-console */
/**
 * Levanta un PostgreSQL embebido para desarrollo local cuando Docker no está
 * disponible (equivalente al servicio `postgres` de docker-compose.yml).
 * Uso: node scripts/dev-db.js [puerto]
 */
const fs = require('node:fs');
const EmbeddedPostgres = require('embedded-postgres').default;

async function main() {
  const port = parseInt(process.argv[2] ?? '5432', 10);
  const pg = new EmbeddedPostgres({
    databaseDir: './.pgdata',
    user: 'wcs',
    password: 'wcs',
    port,
    persistent: true,
  });

  const needsInit = !fs.existsSync('./.pgdata/PG_VERSION');
  if (needsInit) await pg.initialise();
  await pg.start();
  if (needsInit) await pg.createDatabase('wcs_administrative_associate');
  console.log(`PostgreSQL embebido listo en puerto ${port} (db: wcs_administrative_associate)`);
  console.log('Ctrl+C para detener.');

  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
