import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumberString, IsOptional, IsString } from 'class-validator';

export class UpsertContributionDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumberString()
  ordinaryContribution?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumberString()
  admissionFee?: string;
}
