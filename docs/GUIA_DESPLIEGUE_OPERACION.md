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

## 3. CI/CD — qué hace cada job

`.github/workflows/ci.yml`:

| Job | Qué valida | Se ejecuta en |
|---|---|---|
| `lint-and-typecheck` | `prettier --check`, `eslint`, `tsc --noEmit` | push a `main` y PRs |
| `test` | unit (Jest) + e2e (Supertest) contra un Postgres real (`services:` de GH Actions) | push a `main` y PRs |
| `build` | `nest build` compila sin errores | push a `main` y PRs, tras los dos anteriores |
| `docker` | build + push de la imagen a GHCR | **solo** push a `main`, tras `build` |

No hay job de *deploy* real todavía (a un servidor/cluster) porque depende de la infraestructura destino (ECS, Kubernetes, un VPS con Docker Compose, etc.), que no estaba definida al construir el proyecto. Para agregarlo: un job adicional después de `docker` que haga `ssh`+`docker compose pull && up -d`, `kubectl set image`, `aws ecs update-service`, o el mecanismo equivalente de la plataforma elegida, disparado solo en push a `main` (o a un tag `v*` si se prefiere un release manual).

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

### 4.5 Métricas (no implementado — recomendación)

Hoy no hay un endpoint `/metrics` tipo Prometheus. Si el crecimiento del proyecto lo justifica, la vía recomendada es `@willsoto/nestjs-prometheus` (wrapper de `prom-client` para Nest), exponiendo:
- Métricas HTTP estándar (latencia y conteo por ruta/status, ya cubre gran parte de lo útil).
- Métricas de negocio puntuales que sí aportan valor aquí: tiempo de generación de PDF (`reports.generate_document`, ya que involucra lanzar Chromium — es la operación más costosa del sistema), tasa de éxito/fallo de las consultas de `export-data` (por ser un contrato con un sistema externo), duración del ETL.

### 4.6 Rate limiting como señal operativa

`@nestjs/throttler` está activo globalmente (`THROTTLE_LIMIT` peticiones por `THROTTLE_TTL_SECONDS` por IP, default 100/60s) y de forma más estricta en login (**5 intentos/minuto, hardcodeado en `auth.controller.ts`** — si se necesita ajustar, está en el decorador `@Throttle` del endpoint, no en una variable de entorno todavía pese a que `THROTTLE_LOGIN_LIMIT` existe declarada en la validación de env). Cada respuesta incluye los headers `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset`. Un `429` sostenido desde una misma IP en `/auth/login` es la señal más directa de un intento de fuerza bruta — vale la pena tener una alerta simple contando `429` por minuto en los logs.

## 5. Gestión de secretos

Nunca commitear `.env` con valores reales (ya está en `.gitignore`). Lo mínimo indispensable a tratar como secreto: `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL` (contiene credenciales), `SEED_ADMIN_PASSWORD` (solo se usa una vez, no debe persistir en el historial de shell). En producción, inyectarlos vía el secret manager de la plataforma (AWS Secrets Manager/SSM Parameter Store, Kubernetes Secrets, variables protegidas de GitHub Actions para CI) en vez de archivos planos en el servidor.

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

- **PostgreSQL**: usar el mecanismo de backup del proveedor gestionado (snapshots automáticos de RDS/Cloud SQL/etc.) o, si es autoadministrado, `pg_dump` programado con retención acorde a la política de la cooperativa. La ventana mínima recomendada: backups diarios + WAL/point-in-time recovery si el proveedor lo soporta, dado que este es el sistema de registro de asociados y aportes.
- **Durante la migración desde los backends legacy**: las bases de datos legacy quedan intactas (el ETL solo lee), así que actúan como respaldo natural durante toda la ventana de transición — no se recomienda decomisionarlas hasta tener confirmado un ciclo completo de operación estable sobre el nuevo backend.
