import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';

const SQL_DIR = join(__dirname, '..', '..', 'database', 'sql', 'export-data');
const REPORT_DESCRIPTION = 'R-Actualizaciones';

function loadSql(fileName: string): string {
  return readFileSync(join(SQL_DIR, fileName), 'utf-8');
}

/**
 * Exportación de datasets al sistema legacy de nómina/aportes. Las queries
 * viven en archivos .sql versionados (no en query builder) porque son
 * contratos columna-a-columna con un sistema externo; reescribirlas añadiría
 * riesgo de romper el formato de intercambio.
 */
@Injectable()
export class ExportDataService {
  private readonly mainDataSql = loadSql('main-data.sql');
  private readonly supplementaryDataSql = loadSql('supplementary-data.sql');
  private readonly locationDataSql = loadSql('location-data.sql');

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async getMainData(): Promise<Record<string, unknown>[]> {
    return this.dataSource.query(this.mainDataSql);
  }

  async getSupplementaryData(): Promise<Record<string, unknown>[]> {
    return this.dataSource.query(this.supplementaryDataSql);
  }

  async getLocationData(paramsDate: string): Promise<Record<string, unknown>[]> {
    const rows = await this.dataSource.query(this.locationDataSql, [paramsDate]);
    if (rows.length > 0) {
      await this.updateReportDate();
    }
    return rows;
  }

  async getDateReport(): Promise<{ date_report: string } | null> {
    const rows = await this.dataSource.query(
      `SELECT date_report FROM export_reports WHERE description = $1`,
      [REPORT_DESCRIPTION],
    );
    return rows[0] ?? null;
  }

  private async updateReportDate(): Promise<void> {
    const existing = await this.getDateReport();
    if (existing) {
      await this.dataSource.query(
        `UPDATE export_reports SET date_report = NOW() WHERE description = $1`,
        [REPORT_DESCRIPTION],
      );
    } else {
      await this.dataSource.query(
        `INSERT INTO export_reports (description, date_report) VALUES ($1, NOW())`,
        [REPORT_DESCRIPTION],
      );
    }
  }
}
