import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';

/**
 * Usuario administrador inicial para entornos nuevos (dev / primera puesta en
 * marcha). Solo se crea si no existe y si SEED_ADMIN_PASSWORD está definido;
 * los usuarios reales llegan por el ETL.
 */
export async function seedAdminUser(ds: DataSource): Promise<void> {
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) return;

  const existing = await ds.query(`SELECT id FROM users WHERE username = 'admin'`);
  if (existing.length > 0) return;

  const hash = await bcrypt.hash(password, 12);
  await ds.query(
    `INSERT INTO users (employee_code, names, surnames, username, password)
     VALUES ('ADMIN', 'Administrador', 'Sistema', 'admin', $1)`,
    [hash],
  );
  await ds.query(
    `INSERT INTO user_roles (user_id, role_id)
     SELECT u.id, r.id FROM users u, roles r WHERE u.username = 'admin' AND r.name = 'admin'
     ON CONFLICT DO NOTHING`,
  );
}
