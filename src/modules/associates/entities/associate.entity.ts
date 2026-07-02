import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { TypeIdentity, TypeStatus } from '../../catalogs/entities/catalogs.entity';
import { User } from '../../users/entities/user.entity';

/**
 * Asociado de la cooperativa. PK surrogate `id`; la cédula
 * (number_identity + type_identity) es única pero mutable, y sigue siendo
 * el identificador público que usa la API (la capa de servicio resuelve el id).
 */
@Entity('associates')
@Unique(['numberIdentity', 'typeIdentity'])
export class Associate {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'number_identity' })
  numberIdentity!: string;

  @Column({ name: 'type_identity' })
  typeIdentity!: string;

  @ManyToOne(() => TypeIdentity)
  @JoinColumn({ name: 'type_identity' })
  typeIdentityRef?: TypeIdentity;

  @Column()
  names!: string;

  @Column({ name: 'surname_1' })
  surname1!: string;

  @Column({ name: 'surname_2', default: '---' })
  surname2!: string;

  /** Solo existía en WCSC001_AdministrativeNotes; se conserva para no perder datos. */
  @Column({ name: 'date_birth', type: 'date', nullable: true })
  dateBirth!: string | null;

  /** FK a types_status. 'P' = Por actualizar. */
  @Column({ default: 'P' })
  status!: string;

  @ManyToOne(() => TypeStatus)
  @JoinColumn({ name: 'status' })
  statusRef?: TypeStatus;

  /** Fecha de última actualización del expediente (legacy `update_data`). */
  @Column({ name: 'update_data', type: 'timestamptz', nullable: true })
  updateData!: Date | null;

  /** Username del usuario que registró al asociado (legacy `createdBy` -> users.code). */
  @Column({ name: 'created_by', type: 'varchar', nullable: true })
  createdBy!: string | null;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'username' })
  createdByUser?: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
