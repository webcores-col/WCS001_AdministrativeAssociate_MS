import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateNoteDto {
  @ApiProperty({ description: 'Cédula del asociado titular' })
  @IsString()
  @IsNotEmpty()
  numberIdentity!: string;

  @ApiProperty({ description: 'Código del tipo de pagaré (types_notes.code)' })
  @IsString()
  @IsNotEmpty()
  typeNote!: string;

  @ApiProperty({ required: false, description: 'Cédula del codeudor 1' })
  @IsOptional()
  @IsString()
  codeudor1?: string;

  @ApiProperty({ required: false, description: 'Cédula del codeudor 2' })
  @IsOptional()
  @IsString()
  codeudor2?: string;
}
