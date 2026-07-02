import { Column, Entity, PrimaryColumn } from 'typeorm';

/**
 * Catálogos maestros ("otrs" en los backends legacy). Se conservan los
 * códigos como PK porque los datos existentes y la plantilla del PDF los
 * referencian directamente.
 */

@Entity('types_identities')
export class TypeIdentity {
  @PrimaryColumn()
  code!: string;

  @Column({ nullable: true, type: 'varchar' })
  name!: string | null;
}

@Entity('types_notes')
export class TypeNote {
  @PrimaryColumn()
  code!: string;

  @Column({ nullable: true, type: 'varchar' })
  name!: string | null;
}

@Entity('types_status')
export class TypeStatus {
  @PrimaryColumn()
  code!: string;

  @Column()
  concept!: string;
}

@Entity('business')
export class Business {
  @PrimaryColumn()
  code!: number;

  @Column()
  concept!: string;
}

@Entity('civil_status')
export class CivilStatus {
  @PrimaryColumn()
  code!: string;

  @Column({ nullable: true, type: 'varchar' })
  concept!: string | null;
}

@Entity('departments')
export class Department {
  @PrimaryColumn()
  code!: string;

  @Column()
  name!: string;
}

@Entity('locations')
export class Location {
  @PrimaryColumn()
  code!: string;

  @Column()
  name!: string;

  /** Departamento al que pertenece el municipio (columna física del legacy). */
  @Column({ name: 'code_department', type: 'varchar', nullable: true })
  codeDepartment!: string | null;

  /** Añadida en history.sql: código DANE abreviado usado en exportaciones. */
  @Column({ name: 'code_description', type: 'varchar', length: 8, nullable: true })
  codeDescription!: string | null;
}

@Entity('education_levels')
export class EducationLevel {
  @PrimaryColumn()
  code!: string;

  @Column()
  concept!: string;
}

@Entity('ethnic_groups')
export class EthnicGroup {
  @PrimaryColumn()
  code!: string;

  @Column()
  concept!: string;
}

@Entity('headquarters')
export class Headquarters {
  @PrimaryColumn()
  code!: number;

  @Column()
  concept!: string;
}

@Entity('types_contract')
export class TypeContract {
  @PrimaryColumn()
  code!: string;

  @Column()
  concept!: string;
}

@Entity('types_housings')
export class TypeHousing {
  @PrimaryColumn()
  code!: string;

  @Column()
  concept!: string;
}

@Entity('types_job')
export class TypeJob {
  @PrimaryColumn()
  code!: number;

  @Column()
  concept!: string;
}

@Entity('types_occupation')
export class TypeOccupation {
  @PrimaryColumn()
  code!: string;

  @Column()
  concept!: string;
}

@Entity('types_profession')
export class TypeProfession {
  @PrimaryColumn()
  code!: number;

  @Column()
  concept!: string;
}

@Entity('types_reference')
export class TypeReference {
  @PrimaryColumn()
  code!: string;

  @Column()
  concept!: string;
}

@Entity('types_role')
export class TypeRole {
  @PrimaryColumn()
  code!: string;

  @Column()
  concept!: string;
}

@Entity('types_strata')
export class TypeStrata {
  @PrimaryColumn()
  code!: number;

  @Column()
  concept!: string;
}
