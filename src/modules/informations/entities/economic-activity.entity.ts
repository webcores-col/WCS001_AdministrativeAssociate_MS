import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Actividad económica del asociado (1:1). */
@Entity('economic_activities')
export class EconomicActivity {
  @PrimaryColumn({ name: 'associate_id' })
  associateId!: number;

  @OneToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ type: 'varchar', nullable: true })
  occupation!: string | null;

  @Column({ name: 'activity_primary', type: 'varchar', nullable: true })
  activityPrimary!: string | null;

  @Column({ name: 'activity_secondary', type: 'varchar', nullable: true })
  activitySecondary!: string | null;

  /** Declara renta ('S'/'N'). */
  @Column({ name: 'declare_income', type: 'char', length: 1, nullable: true })
  declareIncome!: string | null;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
