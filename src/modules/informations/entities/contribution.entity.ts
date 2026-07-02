import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Aportes del asociado (1:1). */
@Entity('contributions')
export class Contribution {
  @PrimaryColumn({ name: 'associate_id' })
  associateId!: number;

  @OneToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'ordinary_contribution', type: 'numeric', default: 0 })
  ordinaryContribution!: string;

  @Column({ name: 'admission_fee', type: 'numeric', default: 0 })
  admissionFee!: string;
}
