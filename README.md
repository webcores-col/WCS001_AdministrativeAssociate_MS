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

### Gestión de usuarios: el arranque (bootstrap) y el día a día

`POST /users/register` exige el permiso `users:write`, y ese permiso solo lo tiene alguien ya autenticado — es decir, **la API no puede crear su propio primer usuario**. Por eso `npm run seed` hace dos cosas distintas:

1. `seedRbac` — siempre corre, crea/actualiza roles y permisos (`admin`/`operator`/`viewer`). Idempotente, seguro de repetir.
2. `seedAdminUser` — inserta un usuario `admin` **directo por SQL** (sin pasar por guards), solo si `SEED_ADMIN_PASSWORD` está definida en el entorno y **solo si todavía no existe** un usuario `admin` (no lo toca ni resetea la contraseña si ya existe). Es el único punto de entrada al sistema en un entorno nuevo.

A partir de ahí, el flujo es el normal: login como `admin` → `POST /users/register` para crear el resto de usuarios (por defecto quedan con rol `viewer` si no se especifica `roles: [...]` en el body — mínimo privilegio por diseño) → `PUT /users/:id/roles` para reasignar roles después.

En **PDN**, el usuario `admin` seed es un usuario de arranque/*break-glass*, no una cuenta de uso diario: la mayoría de usuarios reales llegan por el ETL (`etl/02-users.ts`, mapeados por `etl/mappings/roles-map.json`), cada uno con su propio `username` — importa para la trazabilidad, ya que `associates.createdBy` guarda ese username y aparece en los reportes PDF. Buenas prácticas para el corte a PDN:

- Pasar `SEED_ADMIN_PASSWORD` solo como variable de entorno puntual en el momento de correr `seed:prod` (nunca en un `.env` commiteado ni persistida después).
- Justo después del primer login, cambiar esa contraseña (`POST /users/change-password`) o directamente dejar de usar la cuenta `admin` genérica para el trabajo diario una vez el ETL ya trajo los usuarios reales con su rol correspondiente.
- Si se pierde la contraseña del seed y no hay ningún otro usuario con `users:write`, no hay recuperación por la API (`seedAdminUser` no resetea si el usuario ya existe) — el único camino es una intervención manual directa en la BD.

## Reportes PDF

`src/modules/reports/templates/format-v3/format.hbs` es una copia **sin modificar el HTML** del formato legacy. Bootstrap 4.6.1 y el logo de COINTRAMIN se embeben localmente (ya no dependen de un CDN ni de Google Drive). El renderizado usa Puppeteer directo (reemplaza jsreport-chrome-pdf, mismo motor Chromium).

Cada PDF generado se puede respaldar opcionalmente en Supabase Storage (`ReportStorageService`) — deshabilitado por defecto, no bloquea la respuesta al cliente si falla. Ver [`docs/GUIA_DESPLIEGUE_OPERACION.md#26-respaldo-de-reportes-pdf-en-supabase-storage-opcional`](docs/GUIA_DESPLIEGUE_OPERACION.md) para activarlo y el análisis de viabilidad/costo.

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

### Runbook de migración: DEV primero, PDN después

Las BD legacy de producción hoy viven en dos proveedores distintos (RDS y Render.com) — el ETL solo hace `SELECT` sobre ellas, nunca escribe, así que el riesgo de sobrecosto no es de "transferencia de datos" (el volumen de este dataset es pequeño, la factura de egress es centavos) sino de **aprovisionar infraestructura extra que se quede corriendo** (una réplica permanente, una instancia más grande "por si acaso"). La regla general: usar un rol de solo lectura sobre la instancia existente y una ventana corta, no escalar nada.

**Fase A — Ensayo en DEV (repetible las veces que haga falta)**

1. Crear un proyecto Supabase de **DEV** separado del de PDN (puede quedar en el plan Free — que se pause por inactividad no es un problema aquí, es justamente lo que evita que genere costo cuando no se está usando).
2. Pedir al equipo de infraestructura un **usuario de solo lectura** (`GRANT SELECT` sobre los esquemas necesarios, no el usuario admin) tanto en la instancia RDS como en la de Render — evita tener que crear una réplica solo para el ETL y limita el blast radius si la credencial se filtra.
3. `ETL_SOURCE_B1_URL` / `ETL_SOURCE_B2_URL` → esas credenciales de solo lectura contra las BD **de producción** (leer no rompe nada); `DATABASE_URL` → el proyecto Supabase de DEV.
4. Correr `npm run etl` (idempotente, se puede repetir sin duplicar) las veces que haga falta hasta que `etl/reports/*.csv` quede limpio y `etl/mappings/roles-map.json` tenga los valores reales de producción — todo esto sin tocar el proyecto Supabase de PDN ni exigir nada extra de RDS/Render más allá de queries `SELECT` puntuales.
5. Smoke test contra DEV: generar el PDF de 2-3 asociados migrados y comparar visualmente contra el legacy; comparar el dataset de `export-data` contra el legacy para los mismos asociados.

**Fase B — Corte a PDN (una sola vez, cuando el backend unificado ya esté desplegado)**

1. Proyecto Supabase de **PDN** ya creado en plan Pro (ver `docs/GUIA_DESPLIEGUE_OPERACION.md` §2.5) con migraciones (`migration:run:prod`) ya aplicadas sobre esquema vacío.
2. Congelar escrituras en los backends legacy (ventana de mantenimiento corta — el ETL para este volumen de datos corre en minutos, no horas).
3. `DATABASE_URL` → proyecto Supabase de PDN; mismas credenciales de solo lectura de la Fase A contra RDS/Render. Ejecutar `npm run etl` **una sola vez** contra la instancia primaria (no hace falta snapshot ni réplica: es una corrida corta y puntual con escrituras congeladas, el costo de CPU/IO extra en RDS/Render durante esa ventana es despreciable para este tamaño de dataset).
4. Repetir la revisión de `etl/reports/*.csv` y el smoke test de la Fase A, ahora contra PDN.
5. Apuntar el frontend a `/api/v1/*` (ver tabla de mapeo de rutas arriba).
6. Rollback: las BD legacy (RDS/Render) quedan intactas durante todo el proceso; si algo falla, el frontend vuelve a apuntar al backend anterior sin pérdida de datos.
7. Solo después de confirmar un ciclo de operación estable sobre el nuevo backend, decomisionar RDS y Render — ahí es donde se materializa el ahorro real (se deja de pagar por las dos instancias legacy), no antes.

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

Si el repositorio tiene configuradas las variables de GCP (`GCP_PROJECT_ID` y afines), el pipeline continúa con un despliegue automático a **Google Cloud Run**: migraciones como Cloud Run Job → deploy de la API por `sha` → smoke test → rollback automático si falla. Ver [`docs/GUIA_DESPLIEGUE_OPERACION.md#27-despliegue-automático-en-cloud-run-proceso-recomendado`](docs/GUIA_DESPLIEGUE_OPERACION.md) para el detalle completo, el costo estimado (~US$25/mes o US$0 en la variante de costo cero) y cómo configurarlo. Si esas variables no están presentes, el pipeline se comporta exactamente igual que antes (solo publica en GHCR).
