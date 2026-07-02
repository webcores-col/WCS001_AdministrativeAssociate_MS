/**
 * Migra los catálogos maestros desde la BD legacy B2 (superconjunto) hacia
 * el esquema unificado. Se ejecuta antes que associates/notes porque estas
 * tienen FKs hacia los catálogos.
 */
import { connectDestination, connectSource } from './lib/connections';
import { logCount, logStep } from './lib/logger';

const STEP = '01-catalogs';

interface CatalogMapping {
  sourceTable: string;
  sourceLabelColumn: string;
  destTable: string;
  destLabelColumn: string;
  extraColumns?: string[];
}

const MAPPINGS: CatalogMapping[] = [
  {
    sourceTable: 'business',
    sourceLabelColumn: 'concept',
    destTable: 'business',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'civil_status',
    sourceLabelColumn: 'concept',
    destTable: 'civil_status',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'departments',
    sourceLabelColumn: 'name',
    destTable: 'departments',
    destLabelColumn: 'name',
  },
  {
    sourceTable: 'locations',
    sourceLabelColumn: 'name',
    destTable: 'locations',
    destLabelColumn: 'name',
    extraColumns: ['code_department', 'code_description'],
  },
  {
    sourceTable: 'education_level',
    sourceLabelColumn: 'concept',
    destTable: 'education_levels',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'ethnic_group',
    sourceLabelColumn: 'concept',
    destTable: 'ethnic_groups',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'headquarters',
    sourceLabelColumn: 'concept',
    destTable: 'headquarters',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_contract',
    sourceLabelColumn: 'concept',
    destTable: 'types_contract',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_housings',
    sourceLabelColumn: 'concept',
    destTable: 'types_housings',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_identities',
    sourceLabelColumn: 'name',
    destTable: 'types_identities',
    destLabelColumn: 'name',
  },
  {
    sourceTable: 'types_job',
    sourceLabelColumn: 'concept',
    destTable: 'types_job',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_notes',
    sourceLabelColumn: 'name',
    destTable: 'types_notes',
    destLabelColumn: 'name',
  },
  {
    sourceTable: 'types_occupation',
    sourceLabelColumn: 'concept',
    destTable: 'types_occupation',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_profession',
    sourceLabelColumn: 'concept',
    destTable: 'types_profession',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_reference',
    sourceLabelColumn: 'concept',
    destTable: 'types_reference',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_role',
    sourceLabelColumn: 'concept',
    destTable: 'types_role',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_status',
    sourceLabelColumn: 'concept',
    destTable: 'types_status',
    destLabelColumn: 'concept',
  },
  {
    sourceTable: 'types_strata',
    sourceLabelColumn: 'concept',
    destTable: 'types_strata',
    destLabelColumn: 'concept',
  },
];

export async function migrateCatalogs(): Promise<void> {
  const source = await connectSource('ETL_SOURCE_B2_URL');
  const destination = await connectDestination();

  try {
    for (const mapping of MAPPINGS) {
      const columns = ['code', mapping.sourceLabelColumn, ...(mapping.extraColumns ?? [])];
      const { rows } = await source.query(
        `SELECT ${columns.join(', ')} FROM ${mapping.sourceTable}`,
      );

      for (const row of rows) {
        const destColumns = ['code', mapping.destLabelColumn, ...(mapping.extraColumns ?? [])];
        const values = [
          row.code,
          row[mapping.sourceLabelColumn],
          ...(mapping.extraColumns ?? []).map((c) => row[c]),
        ];
        const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
        const updates = destColumns
          .filter((c) => c !== 'code')
          .map((c) => `${c} = EXCLUDED.${c}`)
          .join(', ');

        await destination.query(
          `INSERT INTO ${mapping.destTable} (${destColumns.join(', ')}) VALUES (${placeholders})
           ON CONFLICT (code) DO UPDATE SET ${updates}`,
          values,
        );
      }
      logCount(STEP, mapping.destTable, rows.length);
    }
    logStep(STEP, 'Catálogos migrados correctamente');
  } finally {
    await source.end();
  }
}

if (require.main === module) {
  migrateCatalogs()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
