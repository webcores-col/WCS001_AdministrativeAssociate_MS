import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpsertConyugeInformationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  typeIdentity!: string;

  @ApiProperty({ description: 'Cédula del cónyuge' })
  @IsString()
  @IsNotEmpty()
  conyugeNumberIdentity!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  names!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  dExpeditionCity!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  dExpeditionDepartment!: string;

  @ApiProperty()
  @IsISO8601()
  dExpeditionDate!: string;

  @ApiProperty()
  @IsISO8601()
  birthDate!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  residenceAdress?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  department!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  numberTel?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  numberPhone?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  occupation!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  businessName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  jobRole?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  typeContract?: string;
}
