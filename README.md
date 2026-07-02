# WCS001_AdministrativeAssociate_MS

Backend unificado de administración de asociados y pagarés — Cooperativa COINTRAMIN.

Reemplaza y unifica dos backends legacy:

- **WCSC001_AdministrativeNotes** — gestión de pagarés (notes).
- **WCS001_AssociateCustom_Backend** — expediente del asociado, PDF de afiliación (FORMATO VERSION 3) y exportación de datos a un sistema legacy de nómina/aportes.

Stack: NestJS 11 + TypeScript, PostgreSQL + TypeORM, JWT (access + refresh) con RBAC relacional, Puppeteer + Handlebars para reportes, Jest + Supertest para tests, Docker + GitHub Actions para CI/CD.

> **¿Vas a migrar un consumidor (frontend/integración) desde los backends legacy?** Ver [`docs/GUIA_MIGRACION_CONSUMO.md`](docs/GUIA_MIGRACION_CONSUMO.md) — flujo de autenticación, diferencias de códigos HTTP y catálogo de endpoints por caso de uso. La referencia técnica interactiva (siempre sincronizada con el código) vive en `/api/docs` (Swagger) con el servidor corriendo.
>
> **¿Vas a desplegar u operar este backend?** Ver [`docs/GUIA_DESPLIEGUE_OPERACION.md`](docs/GUIA_DESPLIEGUE_OPERACION.md) — proceso de despliegue paso a paso, CI/CD, logging/trazabilidad, health checks, gestión de secretos y troubleshooting.

## Arquitectura

```
src/
  common/          filtro de excepciones, interceptor de envelope, guards/decoradores compartidos
  config/          configuración tipada + validación de env (Joi)
  database/        data-source de TypeORM, migrations, seeds, SQL versionado de export-data
  modules/
    auth/          login, refresh token rotativo, guards JWT/permisos
    users/         usuarios del sistema + roles
    catalogs/      ~18 catálogos maestros (CRUD genérico) + geolocalización
    associates/    CRUD de asociados, contribuciones
    informations/  13 secciones del expediente (personal, laboral, financiera, etc.)
    notes/         pagarés
    reports/       generación del PDF de afiliación (Puppeteer + Handlebars)
    export-data/   exportación de datasets al sistema legacy (SQL crudo versionado)
    health/        healthcheck (Terminus)
etl/               scripts de migración de datos desde los backends legacy
test/              suite e2e (Supertest)
```

Todas las rutas HTTP viven bajo el prefijo `/api/v1`. El envelope de respuesta `{status, code, message, dataset}` se conserva por compatibilidad con el frontend existente (`ResponseEnvelopeInterceptor`).

## Requisitos

- Node.js ≥ 20 (recomendado 22)
- PostgreSQL 16+ (via Docker, o un Postgres embebido local para desarrollo — ver abajo)
- Para el módulo de reportes: Chromium con sus librerías del sistema (`libnspr4`, `libnss3`, `libatk1.0-0`, etc. — en Debian/Ubuntu: `apt-get install chromium`). En Docker esto ya viene resuelto.

## Desarrollo local

```bash
cp .env.example .env          # ajustar JWT_ACCESS_SECRET/JWT_REFRESH_SECRET
npm install
npm run migration:run         # crea el esquema
SEED_ADMIN_PASSWORD='TuPassword123*' npm run seed   # catálogos base + RBAC + usuario admin inicial
npm run start:dev
```

### Base de datos con Docker

```bash
docker compose up -d postgres
```

### Base de datos sin Docker (Postgres embebido, para sandboxes sin permisos de Docker)

```bash
node scripts/dev-db.js 5432   # levanta un Postgres embebido persistente en ./.pgdata
```

## Rutas: mapeo legacy → v1

| Legacy | Nuevo | Nota |
|---|---|---|
| `POST /api/users/login` | `POST /api/v1/auth/login` | agrega `refreshToken` a la respuesta |
| `POST /api/users/register`, `/changePassword` | `POST /api/v1/users/register`, `/change-password` | register ahora requiere permiso `users:write` |
| `GET /api/users/list`, `/data` | `GET /api/v1/users/list`, `/data` | — |
| `POST /api/associates/add` | `POST /api/v1/associates/add` | — |
| `GET /api/associates/list`, `/list/full`, `/list/:id` | `GET /api/v1/associates/list`, `/list/full`, `/list/:numberIdentity` | el parámetro público sigue siendo la cédula |
| `PUT /api/associates/updateData/:id` (rota en legacy) | `PUT /api/v1/associates/list/:numberIdentity` | corregida, requiere auth |
| `DELETE /api/associates/remove/:id` | `DELETE /api/v1/associates/remove/:numberIdentity` | cascada real vía FKs (reemplaza `DeleteFull`) |
| `POST /api/associates/contributions/add` | `POST /api/v1/associates/contributions/add` | — |
| `POST /api/associates/generate-document/:id` | `POST /api/v1/associates/:numberIdentity/generate-document` | Puppeteer en vez de jsreport |
| `POST /api/associate/<sección>-informations` (9 rutas upsert) | `POST /api/v1/associate/<sección>-informations/add` + `GET .../:numberIdentity` | mismo patrón create-or-update |
| `POST /api/notes/add`, `GET /api/notes/list*`, `DELETE .../:id` | equivalentes bajo `/api/v1/notes/*` | pagaré ahora usa PK `id` serial real |
| `GET /api/<catálogo>/list` (~18 rutas) | `GET /api/v1/catalogs/<catálogo>/list` | shape `dataset` conservado; delete ahora sí implementado |
| `GET/POST /api/exportData/*` | `GET/POST /api/v1/export-data/*` | columnas/alias **idénticos** al legacy (contrato con sistema externo) |

## Autenticación y autorización

JWT de acceso (15 min) + refresh token opaco rotativo (14 días). Reutilizar un refresh token ya rotado revoca toda la familia de tokens (detección de robo). Permisos con convención `recurso:acción` (`associates:write`, `reports:generate`, etc.), aplicados vía `@RequirePermissions()` sobre `PermissionsGuard` (global).

Roles seed: `admin` (todos los permisos), `operator` (gestión de asociados/pagarés/reportes), `viewer` (solo lectura). Ver `src/database/seeds/seed-rbac.ts`.

## Reportes PDF

`src/modules/reports/templates/format-v3/format.hbs` es una copia **sin modificar el HTML** del formato legacy. Bootstrap 4.6.1 y el logo de COINTRAMIN se embeben localmente (ya no dependen de un CDN ni de Google Drive). El renderizado usa Puppeteer directo (reemplaza jsreport-chrome-pdf, mismo motor Chromium).

## Exportación de datos (export-data)

Las tres queries hacia el sistema legacy de nómina/aportes viven como SQL versionado en `src/database/sql/export-data/*.sql`. **No se deben reescribir en query builder** — son un contrato columna-a-columna con un sistema externo. `SumFinancial`/`ValidateNull` (funciones PL/pgSQL del legacy) se reemplazaron por subconsultas correlacionadas y `CASE WHEN` equivalentes.

## Migración de datos (ETL)

`etl/` migra datos desde las dos bases legacy hacia el esquema unificado. Es idempotente (se puede ejecutar varias veces sin duplicar datos).

```bash
# En .env:
# ETL_SOURCE_B1_URL=postgres://...  (WCSC001_AdministrativeNotes)
# ETL_SOURCE_B2_URL=postgres://...  (WCS001_AssociateCustom_Backend)
npm run etl
```

Orden de ejecución (`etl/run-etl.ts`): catálogos → usuarios (dedupe por username, B2 gana) → asociados (dedupe por número de identidad, B2 gana) → expediente (13 tablas, solo B2) → notes (dedupe por asociado+tipo+codeudores) → fecha de último reporte → validación automática.

El mapeo de `role`/`permits` (strings libres legacy) a roles RBAC se configura en `etl/mappings/roles-map.json` — completar con los valores reales de producción antes de ejecutar contra datos reales. Usuarios sin mapeo caen al rol `operator` y se reportan en `etl/reports/users-unmapped-roles.csv`.

Reportes de conflictos/huérfanos (nunca versionados, `.gitignore`d): `etl/reports/*.csv`.

### Runbook de corte a producción

1. Congelar escrituras en los backends legacy (ventana de mantenimiento).
2. Ejecutar `npm run etl` contra un snapshot/réplica de las BD de producción.
3. Revisar `etl/reports/*.csv` (conflictos de asociados, usuarios sin rol mapeado, filas huérfanas) con el equipo de negocio.
4. Smoke test manual: generar el PDF de 2-3 asociados migrados y comparar visualmente contra el legacy; comparar el dataset de `export-data` (main-data/supplementary-data) contra el legacy para los mismos asociados.
5. Apuntar el frontend a `/api/v1/*` (ver tabla de mapeo de rutas arriba).
6. Rollback: las BD legacy quedan intactas durante todo el proceso (el ETL solo lee); si algo falla, el frontend puede volver a apuntar al backend anterior sin pérdida de datos.

## Testing

```bash
npm test              # unit (Jest, repos mockeados)
npm run test:e2e       # e2e (Supertest contra una BD Postgres real de test, se recrea en cada run)
npm run test:cov       # cobertura de services
```

Los tests e2e requieren `DATABASE_URL` apuntando a un Postgres accesible; automáticamente crean/recrean una BD `<nombre>_test` (ver `test/global-setup.ts`) y no tocan la BD de desarrollo. El test de generación de PDF se salta automáticamente si Chromium no está disponible en el entorno (típico en sandboxes sin las librerías del sistema; en CI/Docker sí corre).

## Docker

```bash
docker compose up --build   # api + postgres
docker compose run --rm api npm run migration:run:prod
docker compose run --rm api npm run seed:prod
```

La imagen de producción instala Chromium vía `apt` (Debian slim) — no requiere las variables `PUPPETEER_*` de descarga en runtime, solo en el build (`PUPPETEER_SKIP_DOWNLOAD=1`, ya que se usa el Chromium del sistema apuntado por `CHROMIUM_PATH=/usr/bin/chromium`).

## CI/CD

`.github/workflows/ci.yml`: lint + format check + typecheck → tests (unit + e2e contra un servicio Postgres) → build → imagen Docker publicada en GHCR (`ghcr.io/<owner>/wcs001-administrativeassociate-ms`) en pushes a `main`.
