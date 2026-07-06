import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Respaldo best-effort del PDF de afiliación en Supabase Storage.
 * Deshabilitado por defecto (REPORTS_STORAGE_ENABLED=false): si no está
 * configurado, storeCopy() es un no-op. Un fallo de subida nunca debe
 * impedir que el cliente reciba el PDF que ya se generó.
 */
@Injectable()
export class ReportStorageService {
  private readonly logger = new Logger(ReportStorageService.name);
  private readonly client: SupabaseClient | null;
  private readonly bucket: string;

  constructor(config: ConfigService) {
    const enabled = config.get<boolean>('reportsStorage.enabled') ?? false;
    const url = config.get<string>('reportsStorage.supabaseUrl');
    const serviceRoleKey = config.get<string>('reportsStorage.supabaseServiceRoleKey');
    this.bucket = config.get<string>('reportsStorage.bucket') ?? 'affiliation-reports';
    this.client = enabled && url && serviceRoleKey ? createClient(url, serviceRoleKey) : null;
  }

  get isEnabled(): boolean {
    return this.client !== null;
  }

  async storeCopy(numberIdentity: string, pdf: Buffer): Promise<void> {
    if (!this.client) return;

    const path = `${numberIdentity}/${Date.now()}.pdf`;
    const { error } = await this.client.storage.from(this.bucket).upload(path, pdf, {
      contentType: 'application/pdf',
      upsert: false,
    });

    if (error) {
      this.logger.error(
        `No se pudo guardar copia del reporte en Storage (${path}): ${error.message}`,
      );
    }
  }
}
