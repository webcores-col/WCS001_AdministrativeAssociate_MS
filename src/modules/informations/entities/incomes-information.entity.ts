import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Ingresos mensuales del asociado (1:1). */
@Entity('incomes_informations')
export class IncomesInformation {
  @PrimaryColumn({ name: 'associate_id' })
  associateId!: number;

  @OneToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'fixed_activity', type: 'double precision', nullable: true })
  fixedActivity!: number | null;

  @Column({ type: 'double precision', nullable: true })
  business!: number | null;

  @Column({ type: 'double precision', nullable: true })
  pension!: number | null;

  @Column({ type: 'double precision', nullable: true })
  rents!: number | null;

  @Column({ type: 'double precision', nullable: true })
  others!: number | null;

  @Column({ type: 'double precision', nullable: true })
  total!: number | null;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
