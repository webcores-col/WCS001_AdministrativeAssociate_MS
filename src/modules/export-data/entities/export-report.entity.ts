import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Control de fecha del último reporte de exportación al sistema legacy
 * (tabla `reports` en el backend original; fila 'R-Actualizaciones').
 */
@Entity('export_reports')
export class ExportReport {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 18 })
  description!: string;

  @Column({ name: 'date_report', type: 'date' })
  dateReport!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
