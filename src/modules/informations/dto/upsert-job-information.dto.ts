import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpsertJobInformationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  typeContract!: string;

  @ApiProperty()
  @IsInt()
  businessName!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  adress?: string;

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
  phone?: string;

  @ApiProperty()
  @IsISO8601()
  bondingDate!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  jobEmail?: string;

  @ApiProperty()
  @IsInt()
  jobTitle!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  jobRole!: string;

  @ApiProperty({ required: false, default: 0 })
  @IsOptional()
  @IsInt()
  jobGroup?: number;

  @ApiProperty()
  @IsInt()
  campus!: number;
}
