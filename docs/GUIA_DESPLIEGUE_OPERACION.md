# Guía de despliegue y operación — WCS001_AdministrativeAssociate_MS

Dirigida al equipo que despliega, monitorea y da soporte a este backend en producción. Complementa:
- [`README.md`](../README.md) — arquitectura, desarrollo local, mapeo de rutas.
- [`docs/GUIA_MIGRACION_CONSUMO.md`](GUIA_MIGRACION_CONSUMO.md) — contrato de API para consumidores.

## 1. Entornos y variables de configuración

La app valida su configuración al arrancar (`src/config/env.validation.ts`, Joi) — **si falta una variable requerida o tiene un formato inválido, el proceso no levanta**. Eso es intencional: preferible fallar rápido en el arranque que a mitad de una petición.

| Variable | Requerida | Default | Notas |
|---|---|---|---|
| `NODE_ENV` | no | `development` | en `production` desactiva el transport `pino-pretty` (ver §4.1) |
| `PORT` | no | `3999` | |
| `LOG_LEVEL` | no | `info` | `fatal\|error\|warn\|info\|debug\|trace` |
| `DATABASE_URL` | **sí** | — | `postgres://user:pass@host:port/db` |
| `DATABASE_SSL` | no | `false` | poner `true` si el proveedor de BD lo exige (RDS, etc.) |
| `JWT_ACCESS_SECRET` | **sí** | — | mínimo 16 caracteres; **rotar entre entornos**, nunca reusar el de dev en prod |
| `JWT_ACCESS_TTL` | no | `15m` | |
| `JWT_REFRESH_SECRET` | **sí** | — | distinto de `JWT_ACCESS_SECRET` |
| `JWT_REFRESH_TTL_DAYS` | no | `14` | |
| `CORS_ORIGINS` | no | *(vacío = CORS deshabilitado)* | lista separada por comas de orígenes permitidos |
| `THROTTLE_TTL_SECONDS` / `THROTTLE_LIMIT` | no | `60` / `100` | rate limit global por IP |
| `CHROMIUM_PATH` | no | *(usa el Chromium bundle de Puppeteer)* | **en Docker debe ser `/usr/bin/chromium`** — ver §6 troubleshooting |
| `REPORTS_STORAGE_ENABLED` | no | `false` | activa el respaldo de PDFs de afiliación en Supabase Storage — ver §2.6 |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | solo si `REPORTS_STORAGE_ENABLED=true` | — | Service Role Key (no la `anon` key): sube archivos server-side, sin pasar por RLS |
| `SUPABASE_STORAGE_BUCKET` | no | `affiliation-reports` | debe existir en el proyecto Supabase antes de habilitar el flag (ver §2.6) |

Tres entornos típicos: `development` (local, `.env`), `staging`/`production` (secrets inyectados por el orquestador/plataforma, nunca por archivo `.env` commiteado). El `.env.example` documenta el set completo.

## 2. Proceso de despliegue

### 2.1 Build de la imagen

`Dockerfile` es multi-stage: build compila TypeScript y poda devDependencies; runtime instala Chromium vía `apt` (Debian) y corre como usuario no-root. El pipeline de CI (`.github/workflows/ci.yml`, job `docker`) la construye y publica en cada push a `main`:

```
ghcr.io/<owner>/wcs001-administrativeassociate-ms:latest
ghcr.io/<owner>/wcs001-administrativeassociate-ms:<sha>
```

Usa siempre el tag por `sha` para despliegues (no `latest`) para poder hacer rollback determinístico a una imagen específica.

### 2.2 Pasos de despliegue (primera vez o con cambios de esquema)

```bash
docker pull ghcr.io/<owner>/wcs001-administrativeassociate-ms:<sha>

# 1. Migraciones (idempotente, seguro de re-ejecutar)
docker run --rm --env-file .env.production <imagen> npm run migration:run:prod

# 2. Seeds — SOLO la primera vez que se crea la BD (catálogos base + RBAC + admin inicial)
docker run --rm --env-file .env.production -e SEED_ADMIN_PASSWORD='...' <imagen> npm run seed:prod

# 3. Levantar/reemplazar el contenedor de la app
docker run -d --env-file .env.production -p 3999:3999 --name wcs-api <imagen>
```

En Kubernetes/ECS, el paso 1 se modela como un `Job`/tarea de una sola corrida (`initContainer` o *pre-deploy hook*) que debe completar exitosamente antes de que el nuevo despliegue reciba tráfico.

### 2.3 Verificación post-despliegue (smoke test)

```bash
curl -f https://<host>/api/v1/health          # debe responder 200
curl -f https://<host>/api/docs               # Swagger accesible
# login + un endpoint protegido, para confirmar que JWT_ACCESS_SECRET quedó bien configurado
```

Si el proyecto viene de una migración de datos (ETL), seguir además el *runbook* de corte de §"Migración de datos" en el README.

### 2.4 Rollback

Como las imágenes están versionadas por `sha` y las migraciones son aditivas (no se ejecuta `synchronize`), el rollback es: desplegar la imagen del `sha` anterior. Las migraciones de TypeORM tienen `down()` si hiciera falta revertir un cambio de esquema puntual (`npm run migration:revert`), pero en general no es necesario revertir esquema para volver a una versión de código anterior compatible.

### 2.5 Usar Supabase como Postgres de producción

Supabase es Postgres estándar gestionado — no requiere cambios de código, solo de configuración. Resuelve dos brechas que quedaban abiertas en este documento: backups automatizados (§7) y un destino de despliegue definido para la BD.

1. Crear el proyecto en [supabase.com](https://supabase.com/dashboard), plan **Pro** (el plan Free pausa el proyecto tras 7 días de inactividad — inviable en producción).
2. Tomar el **connection string directo** (Settings → Database → Connection string → modo *Session*, puerto `5432`), no el del *connection pooler* (puerto `6543`, PgBouncer en modo *transaction*). El pooler transaccional no soporta bien los prepared statements que usa TypeORM para migraciones; si más adelante se necesita pooling para escalar a múltiples instancias, usarlo solo para el pool de runtime de la app, nunca para `migration:run`.
3. Configurar en el entorno de destino:
   ```
   DATABASE_URL=postgres://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres
   DATABASE_SSL=true
   ```
4. Ejecutar las migraciones contra la BD nueva y, si es la primera vez, los seeds (mismos comandos de §2.2: `migration:run:prod`, luego `seed:prod`).
5. Verificar con el smoke test de §2.3. El healthcheck (`GET /api/v1/health`) ya valida la conexión a Postgres, así que confirma la migración sin pasos adicionales.
6. Activar **backups automáticos + PITR** desde el dashboard de Supabase (Settings → Database → Backups) — reemplaza el `pg_dump` manual descrito en §7.

No migrar además la autenticación a Supabase Auth: el JWT propio (refresh rotativo con detección de robo + RBAC granular en `PermissionsGuard`) ya cubre las necesidades actuales y reescribirlo no aporta valor sin un requisito nuevo (social login, MFA, SSO). Tampoco exponer tablas vía la API REST/GraphQL autogenerada de Supabase (PostgREST) ni usar Row Level Security: la autorización de este sistema vive centralizada en NestJS (`@RequirePermissions()`) y duplicarla en RLS crearía dos fuentes de verdad para permisos.

### 2.6 Respaldo de reportes PDF en Supabase Storage (opcional)

`ReportStorageService` (`src/modules/reports/report-storage.service.ts`) sube una copia de cada PDF de afiliación generado a un bucket de Supabase Storage, en paralelo a la respuesta HTTP — es un respaldo *best-effort*: si la subida falla, solo se registra un log de error (`ReportStorageService`), nunca afecta la respuesta al cliente que ya se envió. Deshabilitado por defecto.

**Viabilidad**: un PDF de afiliación representativo pesa ~185 KB. El plan Pro de Supabase incluye 100 GB de Storage en el mismo costo base (~US$25/mes) que ya cubre la BD — a ese tamaño equivale a **más de 500.000 reportes** antes de pagar overage (~US$0.021/GB/mes adicional). Para este volumen de datos (asociados de una cooperativa) es, en la práctica, capacidad prácticamente ilimitada sin costo incremental real, siempre que la BD ya esté en el plan Pro (ver §2.5) — el plan Free por sí solo (1 GB Storage) no es una opción viable para producción, no por el límite de Storage sino porque el proyecto completo se pausa tras 7 días de inactividad.

Activación:
1. En el dashboard de Supabase, crear el bucket (por defecto `affiliation-reports`) como **privado** (no público) — estos documentos contienen datos personales y financieros de los asociados.
2. Generar una **Service Role Key** (Settings → API) — es la que bypassa RLS para subir archivos desde el backend; nunca usar la `anon` key para esto ni exponerla al frontend.
3. Configurar `REPORTS_STORAGE_ENABLED=true`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en el entorno.

Los objetos se guardan como `<numberIdentity>/<timestamp>.pdf` (una copia por cada generación, no se sobrescriben). Si en el futuro se necesita servirlos de vuelta (por ejemplo, un endpoint "histórico de documentos" para el asociado), se generan URLs firmadas con el mismo cliente (`createSignedUrl`) — no implementado todavía porque no hay ese requisito hoy.

### 2.7 Despliegue automático en Cloud Run (proceso recomendado)

`.github/workflows/ci.yml` ya incluye un job `deploy` que despliega automáticamente en cada push a `main`, **si** las variables/secrets de GCP están configuradas en el repositorio (si no lo están, el job simplemente no corre — no rompe el pipeline existente). Plataforma elegida y por qué:

- **API → Google Cloud Run**: free tier de 2 millones de requests/mes + 180.000 vCPU-segundos + 360.000 GiB-segundos por cuenta de facturación, escala a cero, TLS y URL HTTPS gestionados sin configuración adicional, y corre la imagen Docker existente (con Chromium) sin cambios. Para el tráfico de una cooperativa (decenas de usuarios internos) el consumo esperado queda muy por debajo del free tier — costo esperado de la API: **US$0**. Alternativas descartadas: Fly.io y Koyeb eliminaron/cerraron su free tier durante 2025-2026; Render Free hiberna el servicio y sus 512 MB quedan justos para Chromium.
- **BD → Supabase (ya recomendado en §2.5)** o, en la variante de costo cero, **Neon Free** (scale-to-zero con auto-resume en <500ms, a diferencia de Supabase Free que se pausa ~7 días de inactividad y requiere despausar manualmente — inviable para producción).

**Costos — dos variantes:**

| | Producción (recomendada) | Costo cero |
|---|---|---|
| API (Cloud Run) | US$0 (dentro del free tier) | US$0 |
| BD | Supabase Pro, ~US$25/mes (incluye PITR + 100 GB Storage) | Neon Free (sin PITR — `pg_dump` programado) |
| Respaldo de PDFs | Supabase Storage activo (§2.6) | `REPORTS_STORAGE_ENABLED=false` |
| **Total** | **~US$25/mes** | **US$0** |

#### Preparación de infraestructura (manual, una sola vez)

1. Crear el proyecto de GCP y habilitar las APIs `run`, `artifactregistry`, `secretmanager`, `iamcredentials`.
2. Crear un repositorio Docker en **Artifact Registry** (Cloud Run no puede hacer pull directo desde GHCR):
   ```bash
   gcloud artifacts repositories create wcs001 \
     --repository-format=docker --location=<region>
   ```
3. Configurar **Workload Identity Federation** (auth sin llaves JSON): un pool + provider OIDC restringido a este repositorio de GitHub, y una service account `github-deployer` con los roles `roles/run.admin`, `roles/iam.serviceAccountUser` y `roles/artifactregistry.writer`.
4. Crear una service account de runtime (p.ej. `wcs001-runtime`) con `roles/secretmanager.secretAccessor`, y cargar en **Secret Manager** los valores sensibles: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` (si aplica).
5. Crear el servicio y el job de Cloud Run una primera vez (el workflow de CI solo actualiza la imagen en despliegues siguientes, no crea recursos):
   ```bash
   gcloud run deploy wcs001-api \
     --image <region>-docker.pkg.dev/<project>/wcs001/wcs001-administrativeassociate-ms:<sha-inicial> \
     --region <region> --memory 1Gi --cpu 1 --concurrency 4 \
     --min-instances 0 --max-instances 3 --timeout 60s \
     --service-account wcs001-runtime@<project>.iam.gserviceaccount.com \
     --set-secrets DATABASE_URL=DATABASE_URL:latest,JWT_ACCESS_SECRET=JWT_ACCESS_SECRET:latest,JWT_REFRESH_SECRET=JWT_REFRESH_SECRET:latest \
     --set-env-vars DATABASE_SSL=true,DATABASE_POOL_MAX=5,NODE_ENV=production,CHROMIUM_PATH=/usr/bin/chromium

   gcloud run jobs create wcs001-migrate \
     --image <region>-docker.pkg.dev/<project>/wcs001/wcs001-administrativeassociate-ms:<sha-inicial> \
     --region <region> --memory 512Mi --max-retries 0 \
     --command node --args ./node_modules/typeorm/cli.js,migration:run,-d,dist/database/data-source.js \
     --service-account wcs001-runtime@<project>.iam.gserviceaccount.com \
     --set-secrets DATABASE_URL=DATABASE_URL:latest \
     --set-env-vars DATABASE_SSL=true,NODE_ENV=production
   ```
   Configura el health check de arranque del servicio (`--use-http2` no requerido; el startup probe por defecto de Cloud Run ya usa el puerto expuesto) apuntando a `GET /api/v1/health` — con Terminus validando BD y heap, una revisión que no puede conectarse a la BD nunca recibe tráfico.
6. `DATABASE_POOL_MAX=5`: con hasta 3 instancias (`max-instances`) quedan ≤15 conexiones simultáneas a la BD, por debajo del límite de Supabase Pro / Neon.

#### Variables/secrets a configurar en GitHub (Settings → Secrets and variables → Actions)

| Nombre | Tipo | Valor |
|---|---|---|
| `GCP_PROJECT_ID` | Variable | ID del proyecto GCP |
| `GCP_REGION` | Variable | Región de Cloud Run/Artifact Registry (p.ej. `us-central1`) |
| `GCP_AR_REPO` | Variable | Nombre del repositorio de Artifact Registry (`wcs001`) |
| `GCP_SERVICE` | Variable | Nombre del servicio Cloud Run (`wcs001-api`) |
| `GCP_MIGRATE_JOB` | Variable | Nombre del Cloud Run Job de migraciones (`wcs001-migrate`) |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | Secret | Recurso completo del provider OIDC (paso 3) |
| `GCP_DEPLOYER_SERVICE_ACCOUNT` | Secret | Email de la service account `github-deployer` |

Si `GCP_PROJECT_ID` no está configurada, el job `deploy` (y el push a Artifact Registry dentro de `docker`) se saltan automáticamente — el pipeline sigue publicando solo en GHCR como hasta ahora.

#### Qué hace el job `deploy` en cada push a `main`

1. Captura la revisión de Cloud Run que sirve tráfico hoy (para poder revertir si algo falla).
2. Actualiza el Cloud Run Job de migraciones a la imagen del `sha` actual y lo ejecuta (`--wait`). Si falla, el workflow se detiene aquí: la API sigue corriendo la revisión anterior, nunca queda expuesta a un esquema a medio migrar.
3. Despliega la imagen (por `sha` inmutable, nunca `:latest`) al servicio `wcs001-api`.
4. Smoke test: `GET /api/v1/health` sobre la URL del servicio.
5. Si el smoke test falla, revierte automáticamente el tráfico a la revisión anterior capturada en el paso 1 (`gcloud run services update-traffic --to-revisions <revisión>=100`).

Rollback manual (si hiciera falta más adelante): `gcloud run services update-traffic wcs001-api --to-revisions <revisión-anterior>=100`, o re-desplegar un `sha` previo con `gcloud run deploy` — las imágenes siguen versionadas por `sha` en Artifact Registry igual que en GHCR.

**Dominio y TLS**: la URL `*.run.app` que asigna Cloud Run trae TLS gestionado automáticamente, suficiente para una aplicación de uso interno. Si se necesita un dominio propio, Cloud Run soporta *domain mapping* con certificado automático, sin costo adicional — no es un prerequisito para operar.

## 3. CI/CD — qué hace cada job

`.github/workflows/ci.yml`:

| Job | Qué valida | Se ejecuta en |
|---|---|---|
| `lint-and-typecheck` | `prettier --check`, `eslint`, `tsc --noEmit` | push a `main` y PRs |
| `test` | unit (Jest) + e2e (Supertest) contra un Postgres real (`services:` de GH Actions) | push a `main` y PRs |
| `build` | `nest build` compila sin errores | push a `main` y PRs, tras los dos anteriores |
| `docker` | build + push de la imagen a GHCR (y a Artifact Registry si GCP está configurado) | **solo** push a `main`, tras `build` |
| `deploy` | migraciones (Cloud Run Job) + deploy de la API en Cloud Run + smoke test + rollback automático si falla | **solo** push a `main`, tras `docker`, y solo si las variables de GCP (§2.7) están configuradas |

El job `deploy` requiere el `environment: production` de GitHub Actions — si se configuran *required reviewers* en ese environment (Settings → Environments), cada despliegue a producción queda sujeto a aprobación manual antes de ejecutarse, sin cambiar el workflow.

## 4. Monitoreo y trazabilidad

### 4.1 Logging estructurado

Todas las peticiones y logs de aplicación pasan por `nestjs-pino` (`src/app.module.ts`). En `NODE_ENV=production` la salida es **JSON por línea a stdout** (formato estándar para cualquier agregador: CloudWatch Logs, Loki, ELK/Opensearch, Datadog Logs — todos ingieren stdout de contenedores sin configuración adicional). En `development` se usa `pino-pretty` para lectura humana en consola.

Cada línea de log de una request incluye, entre otros: `req.id`, `req.method`, `req.url`, `res.statusCode`, `responseTime`. Los siguientes campos **se redactan automáticamente** y nunca aparecen en los logs: `req.headers.authorization`, `req.body.password`, `req.body.newPassword`, `req.body.refreshToken`.

Para ajustar el nivel de detalle en producción sin redeploy (si la plataforma lo permite), cambiar `LOG_LEVEL` (`info` por defecto; `debug`/`trace` para diagnósticos puntuales, revertir después — son verbosos).

### 4.2 Trazabilidad de requests (correlation id)

Cada request recibe un `x-request-id`: si el cliente ya envía ese header (por ejemplo, propagado desde el frontend o un API gateway), se reutiliza; si no, se genera un UUID. El id se devuelve en la respuesta (header `x-request-id`) y aparece en *todas* las líneas de log asociadas a esa request (`req.id`).

**Cómo usarlo en un incidente:** con el `x-request-id` que reporta un usuario o que aparece en el log de error, filtrar el agregador de logs por ese valor reconstruye la traza completa de esa petición (entrada, queries, respuesta) sin necesidad de un APM dedicado. Si el sistema crece y se integra un frontend propio, es buena práctica que también loguee/reenvíe este id para poder correlacionar logs de frontend y backend.

### 4.3 Health checks

`GET /api/v1/health` (público, sin auth) usa `@nestjs/terminus` y valida:
- **Conexión a PostgreSQL** (`ping` con timeout de 3s).
- **Heap de memoria** del proceso Node (umbral 512 MB).

Responde `200` si todo está sano, `503` si algo falla, con detalle por check en el body. El `Dockerfile` ya tiene un `HEALTHCHECK` que lo consulta cada 30s (`docker ps` marca el contenedor `unhealthy` si falla 3 veces seguidas). Conectar este mismo endpoint como:
- **readiness/liveness probe** en Kubernetes.
- **health check del target group** en un ALB/NLB de AWS, o el equivalente en el balanceador que se use.

### 4.4 Manejo de errores centralizado

`AllExceptionsFilter` (`src/common/filters/all-exceptions.filter.ts`) captura toda excepción no manejada: **el detalle técnico (stack trace, SQL) se registra en el log del servidor pero nunca se envía al cliente** — corrige la fuga de `define_error` que tenían ambos backends legacy. Al cliente solo llega `{status, code, message}`.

Para alertar automáticamente (PagerDuty, Slack, Sentry, etc.), lo más simple es filtrar el agregador de logs por `level >= error` (pino usa niveles numéricos: 50=error, 60=fatal) — cualquier `500` genuino cae ahí. Los `4xx` (401/403/404/409/422/429) son comportamiento esperado del negocio y no deberían disparar alertas de guardia, aunque sí vale la pena tener un dashboard de su tasa (ver §4.6).

Si se requiere captura de excepciones con contexto enriquecido (breadcrumbs, usuario afectado, etc.) más allá de logs, el punto de integración natural es dentro de `AllExceptionsFilter.catch()`, donde ya se tiene la excepción y el request completos — ahí se añadiría el SDK de Sentry/similar sin tocar el resto del código.

### 4.5 Métricas

No hay un endpoint `/metrics` tipo Prometheus propio. Desplegando en Cloud Run (§2.7), la consola de GCP ya expone sin configuración adicional: latencia y conteo de requests por revisión, uso de CPU/memoria, número de instancias activas y tasa de errores 5xx — cubre buena parte de lo que se necesita operar el servicio. Si más adelante se agrega un agregador propio (Grafana, etc.), la vía recomendada sigue siendo `@willsoto/nestjs-prometheus`, exponiendo además métricas de negocio puntuales: tiempo de generación de PDF (`reports.generate_document`, la operación más costosa del sistema por lanzar Chromium), tasa de éxito/fallo de las consultas de `export-data`, duración del ETL. No se ha implementado porque hoy no hay un agregador que la consuma.

### 4.6 Rate limiting como señal operativa

`@nestjs/throttler` está activo globalmente (`THROTTLE_LIMIT` peticiones por `THROTTLE_TTL_SECONDS` por IP, default 100/60s) y de forma más estricta en login (`THROTTLE_LOGIN_LIMIT`/`THROTTLE_TTL_SECONDS`, default 5/60s — el decorador `@Throttle` en `auth.controller.ts` lee estas variables de entorno directamente, así que se pueden ajustar sin tocar código). Cada respuesta incluye los headers `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset`. Un `429` sostenido desde una misma IP en `/auth/login` es la señal más directa de un intento de fuerza bruta — vale la pena tener una alerta simple contando `429` por minuto en los logs.

## 5. Gestión de secretos

Nunca commitear `.env` con valores reales (ya está en `.gitignore`). Lo mínimo indispensable a tratar como secreto: `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL` (contiene credenciales), `SEED_ADMIN_PASSWORD` (solo se usa una vez, no debe persistir en el historial de shell), `SUPABASE_SERVICE_ROLE_KEY` si se activa el respaldo de reportes (§2.6) — bypassa RLS, equivale a acceso total al proyecto Supabase. Desplegando en Cloud Run (§2.7), estos valores viven en **Secret Manager** y se inyectan al servicio/job vía `--set-secrets`, nunca como variables de entorno planas; el resto de la configuración no sensible (`CORS_ORIGINS`, `DATABASE_SSL`, `DATABASE_POOL_MAX`, etc.) sí puede ir como variables de entorno normales del servicio. En otros destinos de despliegue, el equivalente es el secret manager de esa plataforma (AWS Secrets Manager/SSM Parameter Store, Kubernetes Secrets) — nunca archivos planos en el servidor. Las credenciales de GitHub Actions para el propio pipeline de deploy (§2.7) también son secrets protegidos del repositorio, nunca variables públicas.

## 6. Troubleshooting común

| Síntoma | Causa probable | Solución |
|---|---|---|
| `Could not find Chrome` al generar el PDF, dentro de Docker | `CHROMIUM_PATH` llegó vacío al contenedor (típicamente porque un `.env` de desarrollo sobreescribió el default del Dockerfile vía `env_file`) | fijar `CHROMIUM_PATH=/usr/bin/chromium` explícitamente en `environment:` del compose/orquestador, no depender solo del `.env` |
| `error while loading shared libraries: libnspr4.so` al generar el PDF | falta Chromium del sistema (típico corriendo `node dist/main.js` fuera de Docker, en un host sin esas libs) | usar la imagen Docker, o instalar `chromium` + dependencias vía el gestor de paquetes del SO |
| App no arranca, error de validación de env al boot | falta una variable requerida (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL`) o formato inválido | revisar el mensaje de Joi en el log de arranque, comparar contra `.env.example` |
| `401` inesperado en todos los requests tras un despliegue | `JWT_ACCESS_SECRET` cambió entre instancias/despliegues, invalidando tokens ya emitidos | mantener el mismo secreto entre instancias de un mismo entorno; si se rota a propósito, comunicar que todos los usuarios deberán volver a hacer login |
| `pino-pretty` transport error al arrancar en Docker | `NODE_ENV` llegó como `development` al contenedor (misma causa raíz que el problema de Chromium: `.env` sobreescribiendo el default de producción) | fijar `NODE_ENV=production` explícitamente en `environment:` del compose/orquestador |
| Migración falla por FK ya existente / tabla ya existe | se corrió `migration:run` dos veces en paralelo, o la BD tiene un esquema parcial de un intento fallido anterior | revisar la tabla `migrations` en la BD para ver qué quedó registrado como aplicado; en último caso, restaurar desde backup |

## 7. Backups

- **PostgreSQL**: usar el mecanismo de backup del proveedor gestionado (snapshots automáticos de RDS/Cloud SQL/Supabase/etc. — ver §2.5 para el setup en Supabase, que incluye backups diarios + PITR en el plan Pro sin configuración adicional) o, si es autoadministrado, `pg_dump` programado con retención acorde a la política de la cooperativa. La ventana mínima recomendada: backups diarios + WAL/point-in-time recovery si el proveedor lo soporta, dado que este es el sistema de registro de asociados y aportes. En la variante de costo cero con Neon (§2.7), que no incluye PITR, programar `pg_dump` diario (p.ej. como un segundo Cloud Run Job con un trigger de Cloud Scheduler) es el equivalente mínimo indispensable.
- **Durante la migración desde los backends legacy**: las bases de datos legacy quedan intactas (el ETL solo lee), así que actúan como respaldo natural durante toda la ventana de transición — no se recomienda decomisionarlas hasta tener confirmado un ciclo completo de operación estable sobre el nuevo backend.
- **Reportes PDF respaldados en Storage** (§2.6, si está activo): cubiertos por el mismo backup del proyecto Supabase; no requieren un mecanismo aparte.
