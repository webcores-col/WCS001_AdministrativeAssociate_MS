import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Operaciones en moneda extranjera del asociado (1:N). */
@Entity('currency_operations')
export class CurrencyOperation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'associate_id' })
  associateId!: number;

  @ManyToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column()
  bank!: string;

  @Column()
  city!: string;

  @Column({ default: 'COLOMBIA' })
  country!: string;

  @Column()
  currency!: string;

  @Column({ name: 'number_account' })
  numberAccount!: string;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
