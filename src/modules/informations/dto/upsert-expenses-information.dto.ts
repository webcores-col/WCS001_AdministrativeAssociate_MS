import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class UpsertExpensesInformationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty()
  @IsNumber()
  payments!: number;

  @ApiProperty()
  @IsNumber()
  familyExpenses!: number;

  @ApiProperty()
  @IsNumber()
  personalExpenses!: number;

  @ApiProperty()
  @IsNumber()
  financialObligations!: number;

  @ApiProperty()
  @IsNumber()
  otherExpenses!: number;

  @ApiProperty()
  @IsNumber()
  total!: number;
}
