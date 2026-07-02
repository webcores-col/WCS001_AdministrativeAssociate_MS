import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class AddAssetDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  typeAsset!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ required: false, default: 0 })
  @IsOptional()
  @IsNumber()
  commercialValue?: number;

  @ApiProperty({ required: false, default: 'N' })
  @IsOptional()
  @IsIn(['S', 'N'])
  isMortgage?: string;
}
