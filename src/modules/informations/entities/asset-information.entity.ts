import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Associate } from '../../associates/entities/associate.entity';

/** Activos/bienes del asociado (1:N). */
@Entity('assets_informations')
export class AssetInformation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'associate_id' })
  associateId!: number;

  @ManyToOne(() => Associate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'associate_id' })
  associate?: Associate;

  @Column({ name: 'type_asset' })
  typeAsset!: string;

  @Column({ type: 'varchar', nullable: true })
  description!: string | null;

  @Column({ name: 'commercial_value', type: 'double precision', default: 0 })
  commercialValue!: number;

  /** Hipotecado ('S'/'N'). Columna legacy "isMortgage". */
  @Column({ name: 'is_mortgage', type: 'char', length: 1, default: 'N' })
  isMortgage!: string;

  @Column({ name: 'created_by' })
  createdBy!: string;
}
