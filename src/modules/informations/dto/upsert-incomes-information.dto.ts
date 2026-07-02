import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpsertIncomesInformationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  fixedActivity?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  business?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  pension?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  rents?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  others?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  total?: number;
}
