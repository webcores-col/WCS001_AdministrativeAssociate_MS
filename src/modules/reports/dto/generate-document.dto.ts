import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class GenerateDocumentDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  typeFormat?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  updateDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  updateTime?: string;
}
