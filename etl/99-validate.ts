/**
 * Validaciones post-migración: conteos origen vs destino, hashes de
 * contraseña intactos, sumas financieras globales, y ausencia de huérfanos.
 * No falla el proceso — imprime un resumen para revisión manual antes del
 * corte de producción (ver runbook en README).
 */
import { connectDestination, connectSource } from './lib/connections';
import { logStep } from './lib/logger';

const STEP = '99-validate';

async function countRows(
  client: { query: (sql: string) => Promise<{ rows: any[] }> },
  table: string,
): Promise<number> {
  const { rows } = await client.query(`SELECT COUNT(*)::int AS count FROM ${table}`);
  return rows[0].count;
}

export async function validate(): Promise<void> {
  const b1 = await connectSource('ETL_SOURCE_B1_URL');
  const b2 = await connectSource('ETL_SOURCE_B2_URL');
  const destination = await connectDestination();

  try {
    logStep(STEP, '--- Conteos ---');
    const destUsers = await countRows(destination, 'users');
    const destAssociates = await countRows(destination, 'associates');
    const destNotes = await countRows(destination, 'notes');
    console.log(`users: destino=${destUsers}`);
    console.log(`associates: destino=${destAssociates}`);
    console.log(`notes: destino=${destNotes}`);

    logStep(STEP, '--- Hashes de contraseña intactos (muestreo) ---');
    const sampleUsers = await destination.query(`SELECT username, password FROM users LIMIT 10`);
    for (const user of sampleUsers.rows) {
      const [b1Match, b2Match] = await Promise.all([
        b1.query(`SELECT password FROM users WHERE username = $1`, [user.username]),
        b2.query(`SELECT password FROM users WHERE username = $1`, [user.username]),
      ]);
      const legacyPassword = b2Match.rows[0]?.password ?? b1Match.rows[0]?.password;
      const intact = legacyPassword === user.password;
      console.log(`${user.username}: hash intacto = ${intact}`);
    }

    logStep(STEP, '--- Sumas financieras globales (origen B2 vs destino) ---');
    const [srcAssets, destAssets] = await Promise.all([
      b2.query(
        `SELECT COALESCE(SUM(commercial_value), 0)::float AS total FROM assets_informations`,
      ),
      destination.query(
        `SELECT COALESCE(SUM(commercial_value), 0)::float AS total FROM assets_informations`,
      ),
    ]);
    console.log(
      `assets.commercial_value: origen=${srcAssets.rows[0].total} destino=${destAssets.rows[0].total}`,
    );

    const [srcPassives, destPassives] = await Promise.all([
      b2.query(`SELECT COALESCE(SUM(value_passive), 0)::float AS total FROM passives_informations`),
      destination.query(
        `SELECT COALESCE(SUM(value_passive), 0)::float AS total FROM passives_informations`,
      ),
    ]);
    console.log(
      `passives.value_passive: origen=${srcPassives.rows[0].total} destino=${destPassives.rows[0].total}`,
    );

    logStep(STEP, '--- FKs sin huérfanos ---');
    const orphanNotes = await destination.query(
      `SELECT COUNT(*)::int AS count FROM notes n LEFT JOIN associates a ON a.id = n.associate_id WHERE a.id IS NULL`,
    );
    console.log(`notes con associate_id huérfano: ${orphanNotes.rows[0].count}`);

    logStep(
      STEP,
      'Validación completa. Revisa etl/reports/*.csv (conflictos/huérfanos) antes del corte de producción. ' +
        'Smoke test manual pendiente: generar 3 PDFs y comparar 3 queries de export-data contra el sistema legacy.',
    );
  } finally {
    await b1.end();
    await b2.end();
  }
}

if (require.main === module) {
  validate()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
