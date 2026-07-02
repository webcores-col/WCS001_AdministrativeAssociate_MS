import 'dotenv/config';

/** Deriva la URL de la BD de test a partir de DATABASE_URL, agregando el sufijo `_test`. */
export function getTestDatabaseUrl(): string {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error('DATABASE_URL no está configurada — requerida para los tests e2e');
  return base.replace(/\/([^/?]+)(\?.*)?$/, '/$1_test$2');
}

export function extractDbName(url: string): string {
  const match = url.match(/\/([^/?]+)(\?.*)?$/);
  if (!match) throw new Error(`No se pudo extraer el nombre de la BD de ${url}`);
  return match[1];
}
