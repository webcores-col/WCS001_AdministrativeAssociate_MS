import 'dotenv/config';
import { Client } from 'pg';
import { AppDataSource } from '../../src/database/data-source';

/**
 * Conexiones de solo lectura a las bases de datos legacy. Se usan `pg.Client`
 * planos (no TypeORM) porque el esquema origen no está modelado en este
 * proyecto — solo necesitamos SELECTs.
 */
export async function connectSource(
  envVar: 'ETL_SOURCE_B1_URL' | 'ETL_SOURCE_B2_URL',
): Promise<Client> {
  const url = process.env[envVar];
  if (!url) {
    throw new Error(`${envVar} no está configurada en .env — requerida para el ETL`);
  }
  const client = new Client({ connectionString: url });
  await client.connect();
  return client;
}

export interface PgLikeResult<T> {
  rows: T[];
  rowCount: number;
}

/**
 * Wrapper sobre el DataSource de la app que expone `.query()` con el mismo
 * shape `{rows, rowCount}` que `pg.Client`, para que el resto del ETL trate
 * origen y destino de forma uniforme (DataSource.query() por defecto
 * devuelve solo `raw` — un array plano para SELECT/RETURNING o `[rows,
 * rowCount]` para UPDATE/DELETE — que no es directamente comparable).
 */
export interface DestinationClient {
  query<T = any>(sql: string, params?: unknown[]): Promise<PgLikeResult<T>>;
}

export async function connectDestination(): Promise<DestinationClient> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  const queryRunner = AppDataSource.createQueryRunner();

  return {
    async query<T>(sql: string, params: unknown[] = []): Promise<PgLikeResult<T>> {
      const result = await queryRunner.query(sql, params, true);
      return {
        rows: (result.records ?? []) as T[],
        rowCount: result.affected ?? result.records?.length ?? 0,
      };
    },
  };
}
