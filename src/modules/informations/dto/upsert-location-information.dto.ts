import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpsertLocationInformationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  residenceAdress?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  numberPhone?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  numberTel?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  typeHousing?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  adressWork?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  countryWork?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  departmentWork?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  cityWork?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  numberPhoneWork?: string;
}
