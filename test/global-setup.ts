import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { Client } from 'pg';
import { DataSource } from 'typeorm';
import { seedCatalogs } from '../src/database/seeds/seed-catalogs';
import { seedRbac } from '../src/database/seeds/seed-rbac';
import { extractDbName, getTestDatabaseUrl } from './lib/test-db';

export const E2E_ADMIN_USERNAME = 'e2e_admin';
export const E2E_ADMIN_PASSWORD = 'E2eAdmin123*';

/**
 * Recrea la BD de test desde cero, corre las migraciones y siembra
 * catálogos/RBAC + un usuario admin fijo para los specs e2e.
 * Se ejecuta una sola vez antes de toda la suite (jest globalSetup).
 */
export default async function globalSetup(): Promise<void> {
  const adminConnectionUrl = process.env.DATABASE_URL as string;
  const testUrl = getTestDatabaseUrl();
  const testDbName = extractDbName(testUrl);

  const admin = new Client({ connectionString: adminConnectionUrl });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS "${testDbName}" WITH (FORCE)`);
  await admin.query(`CREATE DATABASE "${testDbName}"`);
  await admin.end();

  const dataSource = new DataSource({
    type: 'postgres',
    url: testUrl,
    entities: [`${__dirname}/../src/modules/**/*.entity.{ts,js}`],
    migrations: [`${__dirname}/../src/database/migrations/*.{ts,js}`],
  });
  await dataSource.initialize();
  await dataSource.runMigrations();

  await seedCatalogs(dataSource);
  await seedRbac(dataSource);

  const passwordHash = await bcrypt.hash(E2E_ADMIN_PASSWORD, 4);
  await dataSource.query(
    `INSERT INTO users (employee_code, names, surnames, username, password)
     VALUES ('E2E', 'E2E', 'Admin', $1, $2)`,
    [E2E_ADMIN_USERNAME, passwordHash],
  );
  await dataSource.query(
    `INSERT INTO user_roles (user_id, role_id)
     SELECT u.id, r.id FROM users u, roles r WHERE u.username = $1 AND r.name = 'admin'`,
    [E2E_ADMIN_USERNAME],
  );

  await dataSource.destroy();
  console.log(`[global-setup] BD de test lista: ${testDbName}`);
}
