import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AddDependentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty({ description: 'Cédula del dependiente' })
  @IsString()
  @IsNotEmpty()
  dependentNumberIdentity!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  typeIdentity?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  names?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  relationship?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  porcentage?: number;
}
