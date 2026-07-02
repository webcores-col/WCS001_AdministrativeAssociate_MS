import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpsertEconomicActivityDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  occupation?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  activityPrimary?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  activitySecondary?: string;

  @ApiProperty({ required: false, description: "Declara renta ('S'/'N')" })
  @IsOptional()
  @IsIn(['S', 'N'])
  declareIncome?: string;
}
