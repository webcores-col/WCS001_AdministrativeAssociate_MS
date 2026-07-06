import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger, LoggerErrorInterceptor } from 'nestjs-pino';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor';
import { ClassSerializerInterceptor } from '@nestjs/common';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);

  app.useLogger(app.get(Logger));
  app.use(helmet());

  // Sin esto, onModuleDestroy (p.ej. el cierre de Chromium en PdfRendererService)
  // nunca se dispara en SIGTERM — crítico en plataformas que apagan instancias
  // al escalar a cero (Cloud Run).
  app.enableShutdownHooks();

  const corsOrigins = config.get<string[]>('corsOrigins') ?? [];
  app.enableCors({
    origin: corsOrigins.length > 0 ? corsOrigins : false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
    exposedHeaders: ['x-request-id', 'X-Total-Count'],
  });

  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      // No se activa forbidNonWhitelisted: el frontend legacy puede enviar
      // campos extra en el body; whitelist ya elimina el riesgo de
      // mass-assignment sin romper esos requests.
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(
    new LoggerErrorInterceptor(),
    new ResponseEnvelopeInterceptor(),
    new ClassSerializerInterceptor(app.get(Reflector)),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('WCS001_AdministrativeAssociate_MS')
    .setDescription(
      'Backend unificado de administración de asociados y pagarés — COINTRAMIN. ' +
        'Unifica WCSC001_AdministrativeNotes y WCS001_AssociateCustom_Backend. ' +
        'Ver también docs/GUIA_MIGRACION_CONSUMO.md para el mapeo funcional de flujos legacy.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Login, refresh token rotativo, logout')
    .addTag('users', 'Usuarios del sistema y asignación de roles')
    .addTag('associates', 'CRUD de asociados y aportes')
    .addTag('associate-informations', 'Expediente del asociado (13 secciones)')
    .addTag('notes', 'Pagarés')
    .addTag('catalogs', 'Catálogos maestros y geolocalización')
    .addTag('reports', 'Generación del PDF de afiliación')
    .addTag('export-data', 'Exportación de datasets al sistema legacy de nómina/aportes')
    .addTag('health', 'Healthcheck')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = config.get<number>('port') ?? 3999;
  await app.listen(port);
}

void bootstrap();
