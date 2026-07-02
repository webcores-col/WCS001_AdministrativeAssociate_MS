import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Role } from './role.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Código de empleado, PK del sistema legacy (`users.code`). */
  @Index({ unique: true })
  @Column({ name: 'employee_code' })
  employeeCode!: string;

  @Column()
  names!: string;

  @Column({ nullable: true, type: 'varchar' })
  surnames!: string | null;

  @Index({ unique: true })
  @Column()
  username!: string;

  @Exclude()
  @Column()
  password!: string;

  @Column({ nullable: true, type: 'varchar' })
  image!: string | null;

  @ManyToMany(() => Role, { eager: true })
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  roles!: Role[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
