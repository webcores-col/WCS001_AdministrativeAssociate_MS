import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Egresos mensuales del asociado (1:1). */
@Entity('expenses_informations')
export class ExpensesInformation {
  @PrimaryColumn({ name: 'associate_id' })
  associateId!: number;

  @OneToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ type: 'double precision' })
  payments!: number;

  @Column({ name: 'family_expenses', type: 'double precision' })
  familyExpenses!: number;

  @Column({ name: 'personal_expenses', type: 'double precision' })
  personalExpenses!: number;

  @Column({ name: 'financial_obligations', type: 'double precision' })
  financialObligations!: number;

  @Column({ name: 'other_expenses', type: 'double precision' })
  otherExpenses!: number;

  @Column({ type: 'double precision' })
  total!: number;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
