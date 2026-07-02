import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { isEnveloped, success } from '../response-envelope';

/**
 * Mantiene el contrato de respuesta legacy { status, code, message, dataset }.
 * Si el controlador ya devuelve un envelope (o un stream/void, p.ej. PDF), no lo toca.
 */
@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((data) => {
        if (data === undefined || data === null) return data;
        if (isEnveloped(data)) return data;
        if (typeof data.pipe === 'function') return data; // streams (PDF)
        return success('Consulta exitosa', { dataset: data });
      }),
    );
  }
}
