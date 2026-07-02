import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Información de ubicación/contacto del asociado (1:1). */
@Entity('location_informations')
export class LocationInformation {
  @PrimaryColumn({ name: 'associate_id' })
  associateId!: number;

  @OneToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'residence_adress', type: 'varchar', nullable: true })
  residenceAdress!: string | null;

  @Column({ default: 'COLOMBIA' })
  country!: string;

  @Column({ type: 'varchar', nullable: true })
  department!: string | null;

  @Column({ type: 'varchar', nullable: true })
  city!: string | null;

  @Column({ name: 'number_phone', type: 'varchar', nullable: true })
  numberPhone!: string | null;

  @Column({ name: 'number_tel', type: 'varchar', nullable: true })
  numberTel!: string | null;

  @Column({ name: 'type_housing', type: 'varchar', nullable: true })
  typeHousing!: string | null;

  @Column({ type: 'varchar', nullable: true })
  email!: string | null;

  @Column({ name: 'adress_work', default: '---' })
  adressWork!: string;

  @Column({ name: 'country_work', default: 'COLOMBIA' })
  countryWork!: string;

  @Column({ name: 'department_work', type: 'varchar', nullable: true })
  departmentWork!: string | null;

  @Column({ name: 'city_work', type: 'varchar', nullable: true })
  cityWork!: string | null;

  @Column({ name: 'number_phone_work', type: 'varchar', nullable: true })
  numberPhoneWork!: string | null;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
