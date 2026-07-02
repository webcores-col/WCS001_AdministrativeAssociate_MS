import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpsertPersonalInformationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty()
  @IsISO8601()
  dExpeditionDate!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  dExpeditionCity?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  dExpeditionDepartment?: string;

  @ApiProperty()
  @IsISO8601()
  birthDate!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  countryBirth?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  departmentBirth?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  cityBirth?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  civilStatu?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiProperty({ required: false, description: "Mujer cabeza de familia ('S'/'N')" })
  @IsOptional()
  @IsIn(['S', 'N'])
  headFamily?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  dependents?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  ethnicGroup?: string;

  @ApiProperty()
  @IsInt()
  socioeconomic!: number;

  @ApiProperty()
  @IsInt()
  profession!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  educationLevel!: string;
}
