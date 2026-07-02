/**
 * Migra pagarés (notes) desde ambas BD legacy, deduplicando por la misma
 * regla de negocio que ya aplica la app (asociado + tipo + codeudores).
 * Remapea associate_id/codeudor1_id/codeudor2_id (cédulas) a los ids
 * internos nuevos vía el mapa de 03-associates.
 */
import { connectDestination, connectSource } from './lib/connections';
import { writeCsvReport } from './lib/csv-writer';
import { logCount, logStep } from './lib/logger';

const STEP = '05-notes';

interface LegacyNote {
  associate_id: string;
  type_note: string;
  codeudor1_id: string | null;
  codeudor2_id: string | null;
}

export async function migrateNotes(numberIdentityToNewId: Map<string, number>): Promise<void> {
  const b1 = await connectSource('ETL_SOURCE_B1_URL');
  const b2 = await connectSource('ETL_SOURCE_B2_URL');
  const destination = await connectDestination();
  const orphans: Record<string, unknown>[] = [];
  const seen = new Set<string>();

  try {
    const [b1Rows, b2Rows] = await Promise.all([
      b1.query<LegacyNote>(`SELECT associate_id, type_note, codeudor1_id, codeudor2_id FROM notes`),
      b2.query<LegacyNote>(`SELECT associate_id, type_note, codeudor1_id, codeudor2_id FROM notes`),
    ]);

    // notes no tiene unique key de negocio a nivel de BD (la app valida duplicados en
    // el service, no en el esquema). Para que el ETL sea re-ejecutable, se reemplaza
    // el conjunto de pagarés de los asociados titulares presentes en este lote de origen.
    const titularIds = [
      ...new Set(
        [...b1Rows.rows, ...b2Rows.rows]
          .map((n) => numberIdentityToNewId.get(n.associate_id))
          .filter((id): id is number => id !== undefined),
      ),
    ];
    if (titularIds.length > 0) {
      await destination.query(`DELETE FROM notes WHERE associate_id = ANY($1)`, [titularIds]);
    }

    let migrated = 0;
    for (const note of [...b1Rows.rows, ...b2Rows.rows]) {
      const dedupeKey = `${note.associate_id}|${note.type_note}|${note.codeudor1_id}|${note.codeudor2_id}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const associateId = numberIdentityToNewId.get(note.associate_id);
      if (!associateId) {
        orphans.push({ reason: 'titular no encontrado', ...note });
        continue;
      }
      const codeudor1Id = note.codeudor1_id
        ? (numberIdentityToNewId.get(note.codeudor1_id) ?? null)
        : null;
      const codeudor2Id = note.codeudor2_id
        ? (numberIdentityToNewId.get(note.codeudor2_id) ?? null)
        : null;
      if (note.codeudor1_id && !codeudor1Id)
        orphans.push({ reason: 'codeudor1 no encontrado', ...note });
      if (note.codeudor2_id && !codeudor2Id)
        orphans.push({ reason: 'codeudor2 no encontrado', ...note });

      await destination.query(
        `INSERT INTO notes (associate_id, type_note, codeudor1_id, codeudor2_id) VALUES ($1, $2, $3, $4)`,
        [associateId, note.type_note, codeudor1Id, codeudor2Id],
      );
      migrated++;
    }

    logCount(STEP, 'notes', migrated);
    if (orphans.length > 0) {
      const path = writeCsvReport('notes-orphans.csv', orphans);
      logStep(STEP, `${orphans.length} pagarés con referencias no resueltas -> ${path}`);
    }
    logStep(STEP, 'Pagarés migrados correctamente');
  } finally {
    await b1.end();
    await b2.end();
  }
}

if (require.main === module) {
  console.error('Este script requiere el mapa de 03-associates. Ejecuta run-etl.ts en su lugar.');
  process.exit(1);
}
