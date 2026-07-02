import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

/**
 * DTO genérico para catálogos. `code` se recibe siempre como string; el
 * servicio lo castea a number para los catálogos cuya PK es INTEGER
 * (business, headquarters, types_job, types_profession, types_strata).
 */
export class UpsertCatalogDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ description: 'Etiqueta descriptiva (name o concept según el catálogo)' })
  @IsString()
  @IsNotEmpty()
  label!: string;
}
