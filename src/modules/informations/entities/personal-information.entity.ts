import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Información personal del asociado (1:1). Nombres de columna heredados del legacy. */
@Entity('personal_informations')
export class PersonalInformation {
  @PrimaryColumn({ name: 'associate_id' })
  associateId!: number;

  @OneToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'd_expedition_date', type: 'date' })
  dExpeditionDate!: string;

  @Column({ name: 'd_expedition_city', type: 'varchar', nullable: true })
  dExpeditionCity!: string | null;

  @Column({ name: 'd_expedition_department', type: 'varchar', nullable: true })
  dExpeditionDepartment!: string | null;

  @Column({ name: 'birth_date', type: 'date' })
  birthDate!: string;

  @Column({ name: 'country_birth', type: 'varchar', nullable: true })
  countryBirth!: string | null;

  @Column({ name: 'department_birth', type: 'varchar', nullable: true })
  departmentBirth!: string | null;

  @Column({ name: 'city_birth', type: 'varchar', nullable: true })
  cityBirth!: string | null;

  @Column({ name: 'civil_statu', type: 'varchar', nullable: true })
  civilStatu!: string | null;

  @Column({ type: 'varchar', nullable: true })
  gender!: string | null;

  /** Mujer cabeza de familia ('S'/'N'). */
  @Column({ name: 'head_family', type: 'varchar', nullable: true })
  headFamily!: string | null;

  @Column({ type: 'int', nullable: true })
  dependents!: number | null;

  @Column({ name: 'ethnic_group', type: 'varchar', nullable: true })
  ethnicGroup!: string | null;

  /** Estrato socioeconómico (FK types_strata). */
  @Column()
  socioeconomic!: number;

  /** FK types_profession. */
  @Column()
  profession!: number;

  @Column({ name: 'education_level' })
  educationLevel!: string;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
