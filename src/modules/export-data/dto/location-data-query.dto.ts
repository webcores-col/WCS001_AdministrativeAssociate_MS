import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601 } from 'class-validator';

export class LocationDataQueryDto {
  @ApiProperty({ description: 'Fecha desde la cual se consideran actualizaciones' })
  @IsISO8601()
  paramsDate!: string;
}
