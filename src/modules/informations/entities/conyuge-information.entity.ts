import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Información del cónyuge del asociado (1:1). */
@Entity('conyuge_informations')
export class ConyugeInformation {
  @PrimaryColumn({ name: 'associate_id' })
  associateId!: number;

  @OneToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'type_identity' })
  typeIdentity!: string;

  @Column({ name: 'number_identity' })
  numberIdentity!: string;

  @Column()
  names!: string;

  @Column({ name: 'd_expedition_city' })
  dExpeditionCity!: string;

  @Column({ name: 'd_expedition_department' })
  dExpeditionDepartment!: string;

  @Column({ name: 'd_expedition_date', type: 'date' })
  dExpeditionDate!: string;

  @Column({ name: 'birth_date', type: 'date' })
  birthDate!: string;

  @Column({ name: 'residence_adress', type: 'varchar', nullable: true })
  residenceAdress!: string | null;

  @Column()
  city!: string;

  @Column()
  department!: string;

  @Column({ type: 'varchar', nullable: true })
  country!: string | null;

  @Column({ name: 'number_tel', default: '---' })
  numberTel!: string;

  @Column({ name: 'number_phone', default: '---' })
  numberPhone!: string;

  @Column()
  occupation!: string;

  @Column({ name: 'business_name', type: 'varchar', nullable: true })
  businessName!: string | null;

  @Column({ name: 'job_role', type: 'varchar', nullable: true })
  jobRole!: string | null;

  @Column({ name: 'type_contract', type: 'varchar', nullable: true })
  typeContract!: string | null;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
