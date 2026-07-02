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

/** Personas a cargo del asociado (1:N). PK legacy compuesta pasa a UNIQUE. */
@Entity('dependents_informations')
@Unique(['associateId', 'numberIdentity'])
export class DependentInformation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'associate_id' })
  associateId!: number;

  @ManyToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'number_identity' })
  numberIdentity!: string;

  @Column({ name: 'type_identity', type: 'varchar', nullable: true })
  typeIdentity!: string | null;

  @Column({ type: 'varchar', nullable: true })
  names!: string | null;

  @Column({ type: 'varchar', nullable: true })
  relationship!: string | null;

  /** Porcentaje de dependencia económica. */
  @Column({ type: 'int', nullable: true })
  porcentage!: number | null;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
