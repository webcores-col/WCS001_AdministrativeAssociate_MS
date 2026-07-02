import { DataSource } from 'typeorm';

export const PERMISSIONS: Record<string, string> = {
  'users:read': 'Consultar usuarios del sistema',
  'users:write': 'Crear/editar usuarios y asignar roles',
  'associates:read': 'Consultar asociados y su expediente',
  'associates:write': 'Crear/editar asociados y su expediente',
  'associates:delete': 'Eliminar asociados',
  'notes:read': 'Consultar pagarés',
  'notes:write': 'Crear pagarés',
  'notes:delete': 'Eliminar pagarés',
  'catalogs:read': 'Consultar catálogos',
  'catalogs:write': 'Administrar catálogos',
  'reports:generate': 'Generar el PDF de afiliación',
  'export-data:read': 'Exportar datasets al sistema legacy',
};

export const ROLES: Record<string, { description: string; permissions: string[] }> = {
  admin: {
    description: 'Administrador: acceso total',
    permissions: Object.keys(PERMISSIONS),
  },
  operator: {
    description: 'Operador: gestión de asociados, pagarés y reportes',
    permissions: [
      'associates:read',
      'associates:write',
      'notes:read',
      'notes:write',
      'catalogs:read',
      'reports:generate',
    ],
  },
  viewer: {
    description: 'Consulta: solo lectura',
    permissions: ['associates:read', 'notes:read', 'catalogs:read'],
  },
};

export async function seedRbac(ds: DataSource): Promise<void> {
  for (const [code, description] of Object.entries(PERMISSIONS)) {
    await ds.query(
      `INSERT INTO permissions (code, description) VALUES ($1, $2)
       ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description`,
      [code, description],
    );
  }
  for (const [name, def] of Object.entries(ROLES)) {
    await ds.query(
      `INSERT INTO roles (name, description) VALUES ($1, $2)
       ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description`,
      [name, def.description],
    );
    for (const permission of def.permissions) {
      await ds.query(
        `INSERT INTO role_permissions (role_id, permission_id)
         SELECT r.id, p.id FROM roles r, permissions p WHERE r.name = $1 AND p.code = $2
         ON CONFLICT DO NOTHING`,
        [name, permission],
      );
    }
  }
}
