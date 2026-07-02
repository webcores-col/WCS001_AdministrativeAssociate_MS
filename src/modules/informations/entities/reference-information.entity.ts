import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Referencias personales ('P') y familiares ('F') del asociado (1:N). */
@Entity('references_informations')
export class ReferenceInformation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'associate_id' })
  associateId!: number;

  @ManyToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'type_reference' })
  typeReference!: string;

  @Column()
  names!: string;

  @Column({ name: 'residence_adress', type: 'varchar', nullable: true })
  residenceAdress!: string | null;

  @Column({ type: 'varchar', nullable: true })
  department!: string | null;

  @Column({ type: 'varchar', nullable: true })
  city!: string | null;

  @Column({ name: 'number_phone', type: 'varchar', nullable: true })
  numberPhone!: string | null;

  @Column({ type: 'varchar', nullable: true })
  relationship!: string | null;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
