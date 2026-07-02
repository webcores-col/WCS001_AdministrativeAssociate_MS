import 'dotenv/config';
import { getTestDatabaseUrl } from './test-db';

// Debe ejecutarse ANTES de importar AppModule: ConfigModule lee
// process.env.DATABASE_URL en el momento en que el módulo se inicializa.
process.env.DATABASE_URL = getTestDatabaseUrl();

import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { LoggerErrorInterceptor } from 'nestjs-pino';
import { AppModule } from '../../src/app.module';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import { ResponseEnvelopeInterceptor } from '../../src/common/interceptors/response-envelope.interceptor';

export async function bootstrapTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();

  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(
    new LoggerErrorInterceptor(),
    new ResponseEnvelopeInterceptor(),
    new ClassSerializerInterceptor(app.get(Reflector)),
  );

  await app.init();
  return app;
}
