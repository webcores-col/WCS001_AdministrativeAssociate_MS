import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAssociateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  typeIdentity!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  names!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  surname1!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  surname2?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsISO8601()
  dateBirth?: string;
}
