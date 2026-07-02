import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Convención `recurso:acción`, p.ej. 'associates:write'. */
  @Column({ unique: true })
  code!: string;

  @Column({ nullable: true, type: 'varchar' })
  description!: string | null;
}
