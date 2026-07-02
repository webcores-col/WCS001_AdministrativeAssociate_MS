/**
 * Orquesta el ETL completo en orden: catálogos -> usuarios -> asociados ->
 * expediente -> notes -> reports -> validación. Ejecución idempotente
 * (ON CONFLICT DO UPDATE/NOTHING en cada paso) para poder ensayar varias
 * veces antes del corte de producción.
 *
 * Uso: npm run etl   (requiere ETL_SOURCE_B1_URL y ETL_SOURCE_B2_URL en .env)
 */
import { migrateCatalogs } from './01-catalogs';
import { migrateUsers } from './02-users';
import { migrateAssociates } from './03-associates';
import { migrateExpediente } from './04-expediente';
import { migrateNotes } from './05-notes';
import { migrateReportsMisc } from './06-reports-misc';
import { validate } from './99-validate';
import { logStep } from './lib/logger';

async function main(): Promise<void> {
  logStep('run-etl', 'Iniciando migración de datos legacy -> WCS001_AdministrativeAssociate_MS');

  await migrateCatalogs();
  const usernameToNewUserId = await migrateUsers();
  const numberIdentityToNewId = await migrateAssociates(usernameToNewUserId);
  await migrateExpediente(numberIdentityToNewId);
  await migrateNotes(numberIdentityToNewId);
  await migrateReportsMisc();
  await validate();

  logStep('run-etl', 'ETL completo.');
}

void main().catch((err) => {
  console.error(err);
  process.exit(1);
});
