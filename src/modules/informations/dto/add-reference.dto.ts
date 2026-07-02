import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AddReferenceDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty({ description: "'P' personal / 'F' familiar" })
  @IsIn(['P', 'F'])
  typeReference!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  names!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  residenceAdress?: string;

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
  relationship?: string;
}
