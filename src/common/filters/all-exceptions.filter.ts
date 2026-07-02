import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { ResponseStatus } from '../response-envelope';

const PG_UNIQUE_VIOLATION = '23505';
const PG_FK_VIOLATION = '23503';

/**
 * Filtro global: responde con el envelope legacy { status, code, message }.
 * El detalle interno (stack, SQL) se registra en logs y NUNCA se envía al cliente
 * (corrige la fuga de `define_error` de los backends legacy).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Error interno del servidor';

    if (exception instanceof HttpException) {
      httpStatus = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const m = (res as Record<string, unknown>).message;
        message = Array.isArray(m) ? m.join('; ') : String(m ?? exception.message);
      }
    } else if (exception instanceof QueryFailedError) {
      const code = (exception.driverError as { code?: string } | undefined)?.code;
      if (code === PG_UNIQUE_VIOLATION) {
        httpStatus = HttpStatus.CONFLICT;
        message = 'El registro ya existe';
      } else if (code === PG_FK_VIOLATION) {
        httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;
        message = 'Referencia inválida a un registro relacionado';
      }
    }

    const stack = exception instanceof Error ? exception.stack : undefined;
    this.logger.error(
      `${request.method} ${request.url} -> ${httpStatus}: ${
        exception instanceof Error ? exception.message : String(exception)
      }`,
      stack,
    );

    const status =
      httpStatus >= 500
        ? ResponseStatus.ERROR
        : httpStatus >= 400
          ? ResponseStatus.WARNING
          : ResponseStatus.SUCCESS;

    response.status(httpStatus).json({ status, code: httpStatus, message });
  }
}
