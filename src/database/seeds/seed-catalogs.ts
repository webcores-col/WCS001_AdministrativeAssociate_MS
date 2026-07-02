import { DataSource } from 'typeorm';

/**
 * Valores base de catálogos extraídos de database/history.sql del backend
 * legacy (registros "SIN ESPECIFICAR" que el flujo de la app asume existentes).
 * El resto de catálogos se puebla con el ETL desde producción.
 */
export async function seedCatalogs(ds: DataSource): Promise<void> {
  const upsert = async (table: string, cols: string[], rows: unknown[][]): Promise<void> => {
    for (const row of rows) {
      const params = row.map((_, i) => `$${i + 1}`).join(', ');
      await ds.query(
        `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${params}) ON CONFLICT (code) DO NOTHING`,
        row,
      );
    }
  };

  await upsert(
    'types_status',
    ['code', 'concept'],
    [
      ['P', 'Por actualizar'],
      ['A', 'Actualizado'],
    ],
  );
  await upsert(
    'types_identities',
    ['code', 'name'],
    [
      ['C', 'C. CIUDADANA'],
      ['O', 'SIN ESPECIFICAR'],
    ],
  );
  await upsert('civil_status', ['code', 'concept'], [['N', 'SIN ESPECIFICAR']]);
  await upsert('ethnic_groups', ['code', 'concept'], [['N', 'NINGUNO']]);
  await upsert('departments', ['code', 'name'], [['00', 'SIN ESPECIFICAR']]);
  await upsert(
    'locations',
    ['code', 'name', 'code_department', 'code_description'],
    [['0000', 'SIN ESPECIFICAR', '00', '0000']],
  );
  await upsert('types_profession', ['code', 'concept'], [[0, 'OTRAS']]);
  await upsert('types_housings', ['code', 'concept'], [['N', 'SIN ESPECIFICAR']]);
  await upsert('types_occupation', ['code', 'concept'], [['0', 'SIN ESPECIFICAR']]);
  await upsert('headquarters', ['code', 'concept'], [[0, 'SIN ESPECIFICAR']]);
  await upsert('types_job', ['code', 'concept'], [[0, 'SIN ESPECIFICAR']]);
}
