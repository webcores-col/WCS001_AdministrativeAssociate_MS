import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'requiredPermissions';

/**
 * Exige que el usuario autenticado tenga TODOS los permisos indicados.
 * Convención `recurso:acción`, p.ej. 'associates:write', 'reports:generate'.
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
