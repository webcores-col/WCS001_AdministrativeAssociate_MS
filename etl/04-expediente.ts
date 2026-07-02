/**
 * Migra las 13 tablas del expediente del asociado desde B2 (único origen:
 * B1 no tiene expediente), remapeando `associate_id` (cédula legacy) al id
 * interno nuevo. Filas cuyo asociado no exista en el mapa (huérfanas) se
 * cuarentenan en un CSV en vez de fallar todo el lote.
 *
 * Nota: el esquema legacy no usa `underscored: true` en Sequelize, así que
 * columnas de nombre camelCase (`createdBy`, `isMortgage`) quedan literales
 * en Postgres y requieren comillas dobles en el SQL de origen.
 */
import { connectDestination, connectSource } from './lib/connections';
import { writeCsvReport } from './lib/csv-writer';
import { logCount, logStep } from './lib/logger';

const STEP = '04-expediente';

type Row = Record<string, unknown>;

interface OneToOneTable {
  sourceTable: string;
  destTable: string;
  /** [columnaOrigen (tal como aparece en el SELECT), columnaDestino] */
  columns: [string, string][];
}

interface OneToManyTable extends OneToOneTable {
  hasSourceId: boolean;
}

const ONE_TO_ONE: OneToOneTable[] = [
  {
    sourceTable: 'personal_informations',
    destTable: 'personal_informations',
    columns: [
      ['d_expedition_date', 'd_expedition_date'],
      ['d_expedition_city', 'd_expedition_city'],
      ['d_expedition_department', 'd_expedition_department'],
      ['birth_date', 'birth_date'],
      ['country_birth', 'country_birth'],
      ['department_birth', 'department_birth'],
      ['city_birth', 'city_birth'],
      ['civil_statu', 'civil_statu'],
      ['gender', 'gender'],
      ['head_family', 'head_family'],
      ['dependents', 'dependents'],
      ['ethnic_group', 'ethnic_group'],
      ['socioeconomic', 'socioeconomic'],
      ['profession', 'profession'],
      ['education_level', 'education_level'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'location_informations',
    destTable: 'location_informations',
    columns: [
      ['residence_adress', 'residence_adress'],
      ['country', 'country'],
      ['department', 'department'],
      ['city', 'city'],
      ['number_phone', 'number_phone'],
      ['number_tel', 'number_tel'],
      ['type_housing', 'type_housing'],
      ['email', 'email'],
      ['adress_work', 'adress_work'],
      ['country_work', 'country_work'],
      ['department_work', 'department_work'],
      ['city_work', 'city_work'],
      ['number_phone_work', 'number_phone_work'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'job_informations',
    destTable: 'job_informations',
    columns: [
      ['type_contract', 'type_contract'],
      ['business_name', 'business_name'],
      ['adress', 'adress'],
      ['city', 'city'],
      ['department', 'department'],
      ['phone', 'phone'],
      ['bonding_date', 'bonding_date'],
      ['job_email', 'job_email'],
      ['job_title', 'job_title'],
      ['job_role', 'job_role'],
      ['job_group', 'job_group'],
      ['campus', 'campus'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'economic_activities',
    destTable: 'economic_activities',
    columns: [
      ['occupation', 'occupation'],
      ['activity_primary', 'activity_primary'],
      ['activity_secondary', 'activity_secondary'],
      ['declare_income', 'declare_income'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'conyuge_informations',
    destTable: 'conyuge_informations',
    columns: [
      ['type_identity', 'type_identity'],
      ['number_identity', 'number_identity'],
      ['names', 'names'],
      ['d_expedition_city', 'd_expedition_city'],
      ['d_expedition_department', 'd_expedition_department'],
      ['d_expedition_date', 'd_expedition_date'],
      ['birth_date', 'birth_date'],
      ['residence_adress', 'residence_adress'],
      ['city', 'city'],
      ['department', 'department'],
      ['country', 'country'],
      ['number_tel', 'number_tel'],
      ['number_phone', 'number_phone'],
      ['occupation', 'occupation'],
      ['business_name', 'business_name'],
      ['job_role', 'job_role'],
      ['type_contract', 'type_contract'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'contributions',
    destTable: 'contributions',
    columns: [
      ['ordinary_contribution', 'ordinary_contribution'],
      ['admission_fee', 'admission_fee'],
    ],
  },
  {
    sourceTable: 'incomes_informations',
    destTable: 'incomes_informations',
    columns: [
      ['fixed_activity', 'fixed_activity'],
      ['business', 'business'],
      ['pension', 'pension'],
      ['rents', 'rents'],
      ['others', 'others'],
      ['total', 'total'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'expenses_informations',
    destTable: 'expenses_informations',
    columns: [
      ['payments', 'payments'],
      ['family_expenses', 'family_expenses'],
      ['personal_expenses', 'personal_expenses'],
      ['financial_obligations', 'financial_obligations'],
      ['other_expenses', 'other_expenses'],
      ['total', 'total'],
      ['"createdBy"', 'created_by'],
    ],
  },
];

const ONE_TO_MANY: OneToManyTable[] = [
  {
    sourceTable: 'dependents_informations',
    destTable: 'dependents_informations',
    hasSourceId: false,
    columns: [
      ['number_identity', 'number_identity'],
      ['type_identity', 'type_identity'],
      ['names', 'names'],
      ['relationship', 'relationship'],
      ['porcentage', 'porcentage'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'references_informations',
    destTable: 'references_informations',
    hasSourceId: true,
    columns: [
      ['type_reference', 'type_reference'],
      ['names', 'names'],
      ['residence_adress', 'residence_adress'],
      ['department', 'department'],
      ['city', 'city'],
      ['number_phone', 'number_phone'],
      ['relationship', 'relationship'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'currency_operations',
    destTable: 'currency_operations',
    hasSourceId: true,
    columns: [
      ['bank', 'bank'],
      ['city', 'city'],
      ['country', 'country'],
      ['currency', 'currency'],
      ['number_account', 'number_account'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'assets_informations',
    destTable: 'assets_informations',
    hasSourceId: true,
    columns: [
      ['type_asset', 'type_asset'],
      ['description', 'description'],
      ['commercial_value', 'commercial_value'],
      ['"isMortgage"', 'is_mortgage'],
      ['"createdBy"', 'created_by'],
    ],
  },
  {
    sourceTable: 'passives_informations',
    destTable: 'passives_informations',
    hasSourceId: false,
    columns: [
      ['debt', 'debt'],
      ['quantity', 'quantity'],
      ['value_passive', 'value_passive'],
      ['entity_passive', 'entity_passive'],
      ['"createdBy"', 'created_by'],
    ],
  },
];

function rawColumnAlias(sourceColumn: string): string {
  // 'X'   -> 'X'      (para poder leer row[alias])
  // '"X"' -> 'X'
  return sourceColumn.replace(/"/g, '');
}

export async function migrateExpediente(numberIdentityToNewId: Map<string, number>): Promise<void> {
  const source = await connectSource('ETL_SOURCE_B2_URL');
  const destination = await connectDestination();
  const orphans: Record<string, unknown>[] = [];

  try {
    for (const table of ONE_TO_ONE) {
      const selectCols = ['associate_id', ...table.columns.map(([src]) => src)];
      const { rows } = await source.query<Row>(
        `SELECT ${selectCols.join(', ')} FROM ${table.sourceTable}`,
      );

      let migrated = 0;
      for (const row of rows) {
        const newAssociateId = numberIdentityToNewId.get(String(row.associate_id));
        if (!newAssociateId) {
          orphans.push({ table: table.sourceTable, associate_id: row.associate_id });
          continue;
        }
        const destCols = ['associate_id', ...table.columns.map(([, dest]) => dest)];
        const values = [newAssociateId, ...table.columns.map(([src]) => row[rawColumnAlias(src)])];
        const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
        const updates = destCols
          .filter((c) => c !== 'associate_id')
          .map((c) => `${c} = EXCLUDED.${c}`)
          .join(', ');
        await destination.query(
          `INSERT INTO ${table.destTable} (${destCols.join(', ')}) VALUES (${placeholders})
           ON CONFLICT (associate_id) DO UPDATE SET ${updates}`,
          values,
        );
        migrated++;
      }
      logCount(STEP, table.destTable, migrated);
    }

    for (const table of ONE_TO_MANY) {
      const selectCols = ['associate_id', ...table.columns.map(([src]) => src)];
      const { rows } = await source.query<Row>(
        `SELECT ${selectCols.join(', ')} FROM ${table.sourceTable}`,
      );

      // Sin unique key de negocio en estas tablas (igual que en el legacy): para que el
      // ETL sea re-ejecutable sin duplicar, se reemplaza el conjunto completo de filas
      // de los asociados presentes en este lote de origen (delete-then-insert).
      const affectedAssociateIds = [
        ...new Set(
          rows
            .map((row) => numberIdentityToNewId.get(String(row.associate_id)))
            .filter((id): id is number => id !== undefined),
        ),
      ];
      if (affectedAssociateIds.length > 0) {
        await destination.query(`DELETE FROM ${table.destTable} WHERE associate_id = ANY($1)`, [
          affectedAssociateIds,
        ]);
      }

      let migrated = 0;
      for (const row of rows) {
        const newAssociateId = numberIdentityToNewId.get(String(row.associate_id));
        if (!newAssociateId) {
          orphans.push({ table: table.sourceTable, associate_id: row.associate_id });
          continue;
        }
        const destCols = ['associate_id', ...table.columns.map(([, dest]) => dest)];
        const values = [newAssociateId, ...table.columns.map(([src]) => row[rawColumnAlias(src)])];
        const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
        await destination.query(
          `INSERT INTO ${table.destTable} (${destCols.join(', ')}) VALUES (${placeholders})
           ON CONFLICT DO NOTHING`,
          values,
        );
        migrated++;
      }
      logCount(STEP, table.destTable, migrated);
    }

    if (orphans.length > 0) {
      const path = writeCsvReport('expediente-orphans.csv', orphans);
      logStep(STEP, `${orphans.length} filas huérfanas (asociado inexistente) -> ${path}`);
    }
    logStep(STEP, 'Expediente migrado correctamente');
  } finally {
    await source.end();
  }
}

if (require.main === module) {
  console.error(
    'Este script requiere el mapa number_identity -> id generado por 03-associates. Ejecuta run-etl.ts en su lugar.',
  );
  process.exit(1);
}
