import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Información laboral del asociado (1:1). */
@Entity('job_informations')
export class JobInformation {
  @PrimaryColumn({ name: 'associate_id' })
  associateId!: number;

  @OneToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'type_contract' })
  typeContract!: string;

  /** FK business.code. */
  @Column({ name: 'business_name' })
  businessName!: number;

  @Column({ type: 'varchar', nullable: true })
  adress!: string | null;

  @Column()
  city!: string;

  @Column()
  department!: string;

  @Column({ type: 'varchar', nullable: true })
  phone!: string | null;

  @Column({ name: 'bonding_date', type: 'date' })
  bondingDate!: string;

  @Column({ name: 'job_email', type: 'varchar', nullable: true })
  jobEmail!: string | null;

  /** FK types_job.code. */
  @Column({ name: 'job_title' })
  jobTitle!: number;

  @Column({ name: 'job_role' })
  jobRole!: string;

  @Column({ name: 'job_group', default: 0 })
  jobGroup!: number;

  /** Sede (FK headquarters.code). */
  @Column()
  campus!: number;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
