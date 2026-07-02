/**
 * Migra la fila de control 'R-Actualizaciones' de la tabla legacy `reports`
 * (B2) hacia `export_reports`, usada por el módulo export-data para saber
 * desde qué fecha reportar actualizaciones.
 */
import { connectDestination, connectSource } from './lib/connections';
import { logStep } from './lib/logger';

const STEP = '06-reports-misc';
const REPORT_DESCRIPTION = 'R-Actualizaciones';

export async function migrateReportsMisc(): Promise<void> {
  const source = await connectSource('ETL_SOURCE_B2_URL');
  const destination = await connectDestination();

  try {
    const { rows } = await source.query(
      `SELECT date_report FROM reports WHERE description = $1 LIMIT 1`,
      [REPORT_DESCRIPTION],
    );

    if (rows.length === 0) {
      logStep(STEP, 'No existe fila R-Actualizaciones en origen; se omite');
      return;
    }

    const existing = await destination.query(
      `SELECT id FROM export_reports WHERE description = $1`,
      [REPORT_DESCRIPTION],
    );
    if (existing.rowCount && existing.rowCount > 0) {
      await destination.query(`UPDATE export_reports SET date_report = $1 WHERE description = $2`, [
        rows[0].date_report,
        REPORT_DESCRIPTION,
      ]);
    } else {
      await destination.query(
        `INSERT INTO export_reports (description, date_report) VALUES ($1, $2)`,
        [REPORT_DESCRIPTION, rows[0].date_report],
      );
    }
    logStep(STEP, 'Fecha de último reporte migrada correctamente');
  } finally {
    await source.end();
  }
}

if (require.main === module) {
  migrateReportsMisc()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
