import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const REPORTS_DIR = join(__dirname, '..', 'reports');

function escapeCsvValue(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Escribe un reporte de conflictos/huérfanos como CSV en etl/reports/. Nunca versionado (ver .gitignore). */
export function writeCsvReport(fileName: string, rows: Record<string, unknown>[]): string {
  mkdirSync(REPORTS_DIR, { recursive: true });
  const filePath = join(REPORTS_DIR, fileName);

  if (rows.length === 0) {
    writeFileSync(filePath, '');
    return filePath;
  }

  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvValue(row[h])).join(',')),
  ];
  writeFileSync(filePath, lines.join('\n'));
  return filePath;
}
