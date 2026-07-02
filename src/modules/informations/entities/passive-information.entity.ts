import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Pasivos/deudas del asociado (1:N). PK legacy compuesta (associate_id, debt) pasa a UNIQUE. */
@Entity('passives_informations')
@Unique(['associateId', 'debt'])
export class PassiveInformation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'associate_id' })
  associateId!: number;

  @ManyToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  /** Tipo/concepto de deuda. */
  @Column()
  debt!: string;

  @Column({ default: 0 })
  quantity!: number;

  @Column({ name: 'value_passive', type: 'double precision', default: 0 })
  valuePassive!: number;

  @Column({ name: 'entity_passive', default: '---' })
  entityPassive!: string;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
