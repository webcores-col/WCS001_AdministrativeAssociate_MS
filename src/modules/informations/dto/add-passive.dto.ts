import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class AddPassiveDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty({ description: 'Tipo/concepto de deuda' })
  @IsString()
  @IsNotEmpty()
  debt!: string;

  @ApiProperty({ required: false, default: 0 })
  @IsOptional()
  @IsInt()
  quantity?: number;

  @ApiProperty({ required: false, default: 0 })
  @IsOptional()
  @IsNumber()
  valuePassive?: number;

  @ApiProperty({ required: false, default: '---' })
  @IsOptional()
  @IsString()
  entityPassive?: string;
}
