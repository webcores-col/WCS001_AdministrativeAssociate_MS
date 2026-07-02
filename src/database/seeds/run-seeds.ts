import { AppDataSource } from '../data-source';
import { seedAdminUser } from './seed-admin-user';
import { seedCatalogs } from './seed-catalogs';
import { seedRbac } from './seed-rbac';

async function main(): Promise<void> {
  const ds = await AppDataSource.initialize();
  try {
    await seedCatalogs(ds);
    console.log('✔ Catálogos base');
    await seedRbac(ds);
    console.log('✔ Roles y permisos');
    await seedAdminUser(ds);
    console.log('✔ Usuario admin (si SEED_ADMIN_PASSWORD está definido)');
  } finally {
    await ds.destroy();
  }
}

void main().catch((err) => {
  console.error(err);
  process.exit(1);
});
