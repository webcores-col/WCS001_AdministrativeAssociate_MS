import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';
import { TypeNote } from '../../catalogs/entities/catalogs.entity';

/**
 * Pagaré: un titular y hasta dos codeudores, todos asociados.
 * PK real `id` serial (corrige la definición legacy que marcaba associate_id).
 */
@Entity('notes')
export class Note {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'associate_id' })
  associateId!: number;

  @ManyToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'type_note' })
  typeNote!: string;

  @ManyToOne(() => TypeNote)
  @JoinColumn({ name: 'type_note' })
  typeNoteRef?: TypeNote;

  @Column({ name: 'codeudor1_id', type: 'int', nullable: true })
  codeudor1Id!: number | null;

  @ManyToOne(() => Associate, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'codeudor1_id' })
  codeudor1?: Associate | null;

  @Column({ name: 'codeudor2_id', type: 'int', nullable: true })
  codeudor2Id!: number | null;

  @ManyToOne(() => Associate, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'codeudor2_id' })
  codeudor2?: Associate | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
