import { Injectable } from '@nestjs/common';
import { ObjectLiteral, Repository } from 'typeorm';

const CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheEntry {
  rows: Map<string, ObjectLiteral>;
  expiresAt: number;
}

/**
 * Cache in-memory (Map, sin dependencias externas) de tablas de catálogo
 * completas, keyed por nombre de tabla. Los catálogos son ~20 tablas
 * pequeñas y casi estáticas; esto evita el N+1 de lookups individuales
 * (p.ej. en la generación del PDF de afiliación, que resuelve decenas de
 * etiquetas por documento). Una sola instancia de proceso: no hace falta
 * invalidación distribuida.
 */
@Injectable()
export class CatalogCacheService {
  private readonly cache = new Map<string, CacheEntry>();

  async getLabel<T extends ObjectLiteral & { code: string | number }>(
    repository: Repository<T>,
    code: string | number | null | undefined,
    field: string,
  ): Promise<string | null> {
    if (code === null || code === undefined || code === '') return null;

    const rows = await this.getRows(repository);
    const row = rows.get(String(code));
    if (!row) return null;
    const value = (row as Record<string, unknown>)[field];
    return value === null || value === undefined ? null : String(value);
  }

  invalidate(tableName: string): void {
    this.cache.delete(tableName);
  }

  private async getRows<T extends ObjectLiteral & { code: string | number }>(
    repository: Repository<T>,
  ): Promise<Map<string, ObjectLiteral>> {
    const tableName = repository.metadata.tableName;
    const cached = this.cache.get(tableName);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.rows;
    }

    const all = await repository.find();
    const rows = new Map<string, ObjectLiteral>();
    for (const row of all) {
      rows.set(String(row.code), row);
    }
    this.cache.set(tableName, { rows, expiresAt: Date.now() + CACHE_TTL_MS });
    return rows;
  }
}
