import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * Paginación aditiva: si el cliente no envía page/limit, el controlador
 * conserva el comportamiento actual (devuelve todas las filas). Solo se
 * activa skip/take cuando se envía al menos uno de los dos.
 */
export class PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Página (1-indexed). Default 1 si se envía limit.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Filas por página (máx. 500). Default 50 si se envía page.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;
}
