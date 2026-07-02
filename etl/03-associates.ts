/**
 * Migra asociados desde ambas BD legacy, deduplicando por `number_identity`
 * (la PK real del esquema legacy). En conflicto, B2 gana (tiene status,
 * update_data y createdBy); `date_birth` solo existe en B1 y se preserva.
 * Devuelve el mapa number_identity -> id interno nuevo, usado por el resto
 * del ETL para remapear FKs.
 */
import { connectDestination, connectSource } from './lib/connections';
import { writeCsvReport } from './lib/csv-writer';
import { logCount, logStep } from './lib/logger';

const STEP = '03-associates';

interface LegacyAssociateB1 {
  number_identity: string;
  type_identity: string;
  names: string;
  surname_1: string;
  surname_2: string | null;
  date_birth: string | null;
}

interface LegacyAssociateB2 {
  number_identity: string;
  type_identity: string;
  names: string;
  surname_1: string;
  surname_2: string | null;
  status: string | null;
  update_data: string | null;
  createdBy: string | null;
}

export async function migrateAssociates(
  usernameToNewUserId: Map<string, number>,
): Promise<Map<string, number>> {
  const b1 = await connectSource('ETL_SOURCE_B1_URL');
  const b2 = await connectSource('ETL_SOURCE_B2_URL');
  const destination = await connectDestination();

  const numberIdentityToNewId = new Map<string, number>();
  const conflicts: Record<string, unknown>[] = [];

  try {
    const [b1Rows, b2Rows] = await Promise.all([
      b1.query<LegacyAssociateB1>(
        `SELECT number_identity, type_identity, names, surname_1, surname_2, date_birth FROM associates`,
      ),
      b2.query<LegacyAssociateB2>(
        `SELECT number_identity, type_identity, names, surname_1, surname_2, status, update_data, "createdBy" FROM associates`,
      ),
    ]);

    const b1ByNumberId = new Map(b1Rows.rows.map((r) => [r.number_identity, r]));
    const b2ByNumberId = new Map(b2Rows.rows.map((r) => [r.number_identity, r]));
    const allNumberIds = new Set([...b1ByNumberId.keys(), ...b2ByNumberId.keys()]);

    for (const numberIdentity of allNumberIds) {
      const fromB1 = b1ByNumberId.get(numberIdentity);
      const fromB2 = b2ByNumberId.get(numberIdentity);

      if (fromB1 && fromB2) {
        const differs =
          fromB1.names !== fromB2.names ||
          fromB1.surname_1 !== fromB2.surname_1 ||
          fromB1.type_identity !== fromB2.type_identity;
        if (differs) {
          conflicts.push({
            numberIdentity,
            b1: JSON.stringify(fromB1),
            b2: JSON.stringify(fromB2),
          });
        }
      }

      const winner = fromB2 ?? fromB1!;
      const createdByUsername =
        fromB2 && 'createdBy' in fromB2 && fromB2.createdBy
          ? await resolveCreatedByUsername(destination, usernameToNewUserId, fromB2.createdBy)
          : null;

      const result = await destination.query(
        `INSERT INTO associates (number_identity, type_identity, names, surname_1, surname_2, date_birth, status, update_data, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'P'), $8, $9)
         ON CONFLICT (number_identity, type_identity) DO UPDATE SET
           names = EXCLUDED.names, surname_1 = EXCLUDED.surname_1, surname_2 = EXCLUDED.surname_2,
           date_birth = COALESCE(associates.date_birth, EXCLUDED.date_birth),
           status = EXCLUDED.status, update_data = EXCLUDED.update_data, created_by = EXCLUDED.created_by
         RETURNING id`,
        [
          winner.number_identity,
          winner.type_identity,
          winner.names,
          winner.surname_1,
          winner.surname_2,
          fromB1?.date_birth ?? null,
          fromB2?.status ?? null,
          fromB2?.update_data ?? null,
          createdByUsername,
        ],
      );
      numberIdentityToNewId.set(numberIdentity, result.rows[0].id);
    }

    logCount(STEP, 'associates', numberIdentityToNewId.size);
    if (conflicts.length > 0) {
      const path = writeCsvReport('associates-conflicts.csv', conflicts);
      logStep(STEP, `${conflicts.length} conflictos de datos entre B1/B2 -> ${path} (se usó B2)`);
    }
    logStep(STEP, 'Asociados migrados correctamente');
    return numberIdentityToNewId;
  } finally {
    await b1.end();
    await b2.end();
  }
}

/** El legacy `createdBy` guardaba el `code` (employee_code) del usuario; lo traducimos a username. */
async function resolveCreatedByUsername(
  destination: Awaited<ReturnType<typeof connectDestination>>,
  usernameToNewUserId: Map<string, number>,
  legacyEmployeeCode: string,
): Promise<string | null> {
  const found = await destination.query(`SELECT username FROM users WHERE employee_code = $1`, [
    legacyEmployeeCode,
  ]);
  if (found.rowCount && found.rowCount > 0) return found.rows[0].username;
  return usernameToNewUserId.size > 0 ? null : null;
}

if (require.main === module) {
  (async () => {
    const { migrateUsers } = await import('./02-users');
    const usernameToNewUserId = await migrateUsers();
    await migrateAssociates(usernameToNewUserId);
  })()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
