/**
 * Envelope de respuesta heredado de los backends legacy (indevUtil.js).
 * El frontend existente depende de este shape: { status, code, message, ... }.
 */
export const ResponseStatus = {
  SUCCESS: 'SUCCESS',
  WARNING: 'WARNING',
  ERROR: 'ERROR',
} as const;

export const ResponseCode = {
  SUCCESS: 200,
  WARNING: 202,
  ERROR: 500,
} as const;

export interface ResponseEnvelope<T = unknown> {
  status: (typeof ResponseStatus)[keyof typeof ResponseStatus];
  code: number;
  message: string;
  dataset?: T;
  [key: string]: unknown;
}

export function isEnveloped(value: unknown): value is ResponseEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    'code' in value &&
    'message' in value
  );
}

export function success<T>(message: string, extra?: Record<string, unknown>): ResponseEnvelope<T> {
  return { status: ResponseStatus.SUCCESS, code: ResponseCode.SUCCESS, message, ...extra };
}

export function warning(message: string, extra?: Record<string, unknown>): ResponseEnvelope {
  return { status: ResponseStatus.WARNING, code: ResponseCode.WARNING, message, ...extra };
}
