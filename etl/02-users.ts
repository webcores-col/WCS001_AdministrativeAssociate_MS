/**
 * Migra usuarios del sistema desde ambas BD legacy, deduplicando por
 * `username` (B2 gana si el usuario existe en ambas). Los hashes bcrypt se
 * conservan tal cual — el login sigue funcionando sin resetear contraseñas.
 * El `role` string legacy se mapea a un rol RBAC vía etl/mappings/roles-map.json;
 * sin mapeo, cae al rol por defecto y se reporta.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { connectDestination, connectSource } from './lib/connections';
import { writeCsvReport } from './lib/csv-writer';
import { logCount, logStep } from './lib/logger';

const STEP = '02-users';

interface LegacyUser {
  code: string;
  names: string;
  surnames: string | null;
  username: string;
  password: string;
  role: string | null;
  permits: string | null;
  image: string | null;
}

interface RolesMap {
  map: Record<string, string>;
  defaultRole: string;
}

function loadRolesMap(): RolesMap {
  const raw = readFileSync(join(__dirname, 'mappings', 'roles-map.json'), 'utf-8');
  const parsed = JSON.parse(raw);
  return { map: parsed.map, defaultRole: parsed.defaultRole };
}

export async function migrateUsers(): Promise<Map<string, number>> {
  const b1 = await connectSource('ETL_SOURCE_B1_URL');
  const b2 = await connectSource('ETL_SOURCE_B2_URL');
  const destination = await connectDestination();
  const rolesMap = loadRolesMap();

  const usernameToNewId = new Map<string, number>();
  const unmapped: Record<string, unknown>[] = [];

  try {
    const [b1Users, b2Users] = await Promise.all([
      b1.query<LegacyUser>(
        `SELECT code, names, surnames, username, password, role, permits, image FROM users`,
      ),
      b2.query<LegacyUser>(
        `SELECT code, names, surnames, username, password, role, permits, image FROM users`,
      ),
    ]);

    const merged = new Map<string, LegacyUser>();
    for (const u of b1Users.rows) merged.set(u.username.toLowerCase(), u);
    for (const u of b2Users.rows) merged.set(u.username.toLowerCase(), u); // B2 gana

    for (const user of merged.values()) {
      const roleName = user.role ? rolesMap.map[user.role] : undefined;
      const finalRole = roleName ?? rolesMap.defaultRole;
      if (!roleName) {
        unmapped.push({
          username: user.username,
          legacyRole: user.role,
          legacyPermits: user.permits,
          assignedRole: finalRole,
        });
      }

      const existing = await destination.query(`SELECT id FROM users WHERE username = $1`, [
        user.username.toLowerCase(),
      ]);
      let userId: number;
      if (existing.rowCount && existing.rowCount > 0) {
        userId = existing.rows[0].id;
      } else {
        const inserted = await destination.query(
          `INSERT INTO users (employee_code, names, surnames, username, password, image)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [
            user.code,
            user.names,
            user.surnames,
            user.username.toLowerCase(),
            user.password,
            user.image,
          ],
        );
        userId = inserted.rows[0].id;
      }

      await destination.query(
        `INSERT INTO user_roles (user_id, role_id)
         SELECT $1, r.id FROM roles r WHERE r.name = $2
         ON CONFLICT DO NOTHING`,
        [userId, finalRole],
      );

      usernameToNewId.set(user.username.toLowerCase(), userId);
    }

    logCount(STEP, 'users', merged.size);
    if (unmapped.length > 0) {
      const path = writeCsvReport('users-unmapped-roles.csv', unmapped);
      logStep(STEP, `${unmapped.length} usuarios sin mapeo de rol -> ${path}`);
    }
    logStep(STEP, 'Usuarios migrados correctamente');
    return usernameToNewId;
  } finally {
    await b1.end();
    await b2.end();
  }
}

if (require.main === module) {
  migrateUsers()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
