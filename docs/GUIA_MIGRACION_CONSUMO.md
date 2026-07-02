# Guía de migración de consumo — WCS001_AdministrativeAssociate_MS

Dirigida a equipos que hoy consumen `WCSC001_AdministrativeNotes` y/o `WCS001_AssociateCustom_Backend` (frontend, integraciones, scripts) y necesitan apuntar a este backend unificado.

> **Referencia técnica interactiva (siempre actualizada):** con el servidor corriendo, abre `http://localhost:3999/api/docs` (Swagger UI). Ahí puedes ver cada endpoint, su DTO de entrada, ejemplo de respuesta y probarlo en vivo con el botón "Authorize" (pega el `accessToken`). Esta guía complementa Swagger explicando el **flujo funcional** y las **diferencias de comportamiento** frente al legacy; Swagger es la fuente de verdad del contrato exacto de cada campo.

## 1. Qué cambia y qué no

| | Antes (legacy) | Ahora |
|---|---|---|
| Prefijo de rutas | `/api/...` (dos backends distintos, dos puertos) | `/api/v1/...` (un solo backend) |
| Identificador de asociado en la URL | cédula (`number_identity`) | **sigue siendo la cédula** — internamente hay un id numérico, pero nunca lo ves en la API pública |
| Formato de respuesta | `{status, code, message, ...}` | **igual**, se conservó a propósito (`ResponseEnvelopeInterceptor`) |
| Autenticación | 1 token JWT de 30 días | access token (15 min) + refresh token rotativo — ver §3 |
| **Código HTTP en errores/avisos** | casi siempre `200` o `202`, rara vez `500` | **códigos REST reales**: `401/403/404/409/422/429/500` — ver §2, es el cambio que más te puede romper el cliente HTTP |
| Autorización | ninguna (solo login válido) | permisos por endpoint (`RequirePermissions`) — un usuario puede recibir `403` aunque el token sea válido |
| Generación de PDF | mismo diseño | mismo diseño (pixel-idéntico), motor Puppeteer en vez de jsreport |

## 2. Formato de respuesta y códigos HTTP — **lee esto primero**

El **shape** del JSON no cambió:

```json
{ "status": "SUCCESS", "code": 200, "message": "Consulta exitosa", "dataset": { ... } }
```

Lo que sí cambió es **qué código HTTP acompaña cada caso**. El legacy usaba casi siempre `200` (éxito) o `202` (cualquier aviso: no encontrado, duplicado, validación fallida) y reservaba `500` solo para errores inesperados. Este backend usa códigos REST estándar:

| Situación | HTTP legacy | HTTP nuevo |
|---|---|---|
| Éxito en consulta (`GET`) | `200` | `200` |
| Éxito en creación (`POST`) | `200` | `201` |
| Falta el token / token inválido o expirado | `202` o `404` (inconsistente) | `401` |
| Token válido pero sin el permiso requerido | *(no existía este concepto)* | `403` |
| Recurso no encontrado (asociado, pagaré, catálogo…) | `202` | `404` |
| Conflicto (duplicado: cédula repetida, pagaré repetido, username repetido) | `202` | `409` |
| Body inválido (falta un campo requerido, tipo incorrecto) | `202` | `400` |
| Referencia a un catálogo/FK inexistente | `202` | `422` |
| Demasiadas peticiones (rate limit, ej. 5 intentos de login/min) | *(no existía)* | `429` |
| Error interno inesperado | `500` | `500` (sin detalle técnico expuesto, antes sí se filtraba `define_error`) |

**Acción concreta para el equipo consumidor:** si tu cliente HTTP (axios, fetch, etc.) solo distinguía `status === 200` de "todo lo demás", no necesitas cambiar nada. Si en cambio tenías lógica que miraba `response.status === 202` para decidir "mostrar warning pero seguir", esa lógica debe pasar a mirar el **código HTTP real** (`404`, `409`, `400`, `422`) o, más robusto, seguir mirando el campo `body.status` (`"WARNING"` / `"ERROR"`) que se mantiene igual en todos los casos.

## 3. Autenticación — flujo completo

### 3.1 Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "username": "jdoe", "password": "..." }
```

Respuesta (`201`):
```json
{
  "status": "SUCCESS", "code": 200, "message": "Consulta exitosa",
  "dataset": {
    "user": { "id": 1, "username": "jdoe", "roles": [ { "name": "operator", "permissions": [...] } ] },
    "accessToken": "eyJ...",
    "refreshToken": "a1b2c3..."
  }
}
```

Guarda **ambos** tokens. El `accessToken` va en cada petición:

```http
Authorization: Bearer eyJ...
```

### 3.2 El access token expira a los 15 minutos

Cuando una petición devuelva `401`, usa el `refreshToken` para obtener un par nuevo:

```http
POST /api/v1/auth/refresh
Content-Type: application/json

{ "refreshToken": "a1b2c3..." }
```

Devuelve un **nuevo** `accessToken` y `refreshToken`. **El `refreshToken` usado queda invalidado** (rotación): guarda siempre el más reciente, descarta el anterior. Si reutilizas uno ya usado, el servidor revoca toda la sesión por seguridad y tendrás que volver a hacer login.

### 3.3 Logout

```http
POST /api/v1/auth/logout
Content-Type: application/json

{ "refreshToken": "a1b2c3..." }
```

### 3.4 Permisos (nuevo — no existía en el legacy)

Cada endpoint protegido exige uno o más permisos (`recurso:acción`, ej. `associates:write`). Si el usuario autenticado no los tiene, la respuesta es `403` con un mensaje indicando qué permiso falta. Los roles predefinidos (`admin`, `operator`, `viewer`) ya traen conjuntos de permisos razonables — ver `src/database/seeds/seed-rbac.ts` para la tabla completa, o pedirle a un `admin` que ajuste los roles vía `PUT /api/v1/users/:id/roles`.

## 4. Catálogo funcional de flujos (con ejemplos)

### 4.1 Registrar un asociado

```http
POST /api/v1/associates/add
Authorization: Bearer ...

{ "numberIdentity": "123456", "typeIdentity": "C", "names": "Juan", "surname1": "Pérez" }
```
- Requiere permiso `associates:write`.
- `409` si ya existe un asociado con esa cédula+tipo (antes era `202` con el mismo mensaje).

### 4.2 Completar el expediente

Cada sección del expediente (personal, ubicación, laboral, económica, cónyuge, ingresos, egresos) sigue el mismo patrón *upsert* que en el legacy: un `POST .../add` crea o actualiza según exista, y un `GET .../:numberIdentity` consulta.

```http
POST /api/v1/associate/personal-informations/add
{ "numberIdentity": "123456", "dExpeditionDate": "2010-01-01", "birthDate": "1990-01-01",
  "socioeconomic": 2, "profession": 0, "educationLevel": "PRIM" }
```

Las secciones de lista (dependientes, referencias, operaciones en divisa, activos, pasivos) usan `POST .../add`, `GET .../:numberIdentity` (lista) y `DELETE .../:numberIdentity/:itemId`.

### 4.3 Generar el PDF de afiliación

```http
POST /api/v1/associates/123456/generate-document
{ "typeFormat": "Actualización", "location": "Bogotá", "updateDate": "2026-07-01", "updateTime": "10:00" }
```
Respuesta: binario `application/pdf` (idéntico al streaming legacy, con `Content-Disposition` correcto ahora — el legacy tenía un typo `Content-Disposicion`). Requiere permiso `reports:generate`.

### 4.4 Pagarés (notes)

```http
POST /api/v1/notes/add
{ "numberIdentity": "123456", "typeNote": "PAG1", "codeudor1": "789012" }
```
- `409` si ya existe un pagaré idéntico (mismo asociado+tipo+codeudores) — antes `202`.
- `GET /api/v1/notes/list/:numberIdentity` para listar los de un asociado; `DELETE /api/v1/notes/list/:noteId` para borrar por id.

### 4.5 Catálogos

```http
GET /api/v1/catalogs/types-identities/list
GET /api/v1/catalogs/civil-status/list
POST /api/v1/catalogs/types-notes/add   { "code": "PAG2", "label": "Pagaré especial" }
DELETE /api/v1/catalogs/types-notes/remove/PAG2
```
Todos los ~18 catálogos siguen el mismo patrón CRUD (antes algunos como `deleteType` **no estaban implementados** en el legacy; ahora sí). Departamentos y municipios son de solo lectura: `GET /api/v1/catalogs/geolocations/departments/list` y `.../locations/list/department/:codeDepartment`.

### 4.6 Exportación al sistema de nómina/aportes (export-data)

```http
GET /api/v1/export-data/main-data
GET /api/v1/export-data/supplementary-data
POST /api/v1/export-data/location-data   { "paramsDate": "2026-01-01" }
GET /api/v1/export-data/date-report
```
**Las columnas del dataset son idénticas byte a byte al legacy** (mismos nombres en mayúsculas/español, mismo orden) — este es un contrato con un sistema externo y se preservó a propósito. No requiere cambios en quien consuma estos endpoints salvo la URL base.

## 5. Checklist de migración para un equipo consumidor

- [ ] Cambiar la URL base a `/api/v1` (un solo host/puerto en vez de dos).
- [ ] Implementar el flujo de refresh token (§3.2) — el token ya no dura 30 días.
- [ ] Revisar cualquier lógica de cliente que dependa de `response.status === 202`; migrar a mirar `body.status` o los códigos HTTP reales (§2).
- [ ] Manejar `403` (permisos insuficientes) como un caso distinto de `401` (no autenticado) en la UI.
- [ ] Verificar que el rol asignado a cada usuario tenga los permisos que tu flujo necesita (pedir a un `admin` si falta alguno).
- [ ] Probar los endpoints nuevos/corregidos que en el legacy estaban rotos o sin implementar: `PUT /associates/list/:numberIdentity` (antes `updateData` no persistía nada), `DELETE /catalogs/types-notes/remove/:code` (antes sin implementar).
- [ ] Para integraciones automatizadas de exportación: validar que el dataset de `/export-data/*` siga cuadrando columna a columna contra lo que ya procesa el sistema legacy externo.

## 6. Explorar y probar sin escribir código

1. Levanta el backend (`npm run start:dev` o `docker compose up`).
2. Abre `http://localhost:3999/api/docs`.
3. Ejecuta `POST /auth/login`, copia el `accessToken` de la respuesta.
4. Click en "Authorize" (candado arriba a la derecha), pega `Bearer <token>`.
5. Ya puedes ejecutar cualquier endpoint protegido directamente desde el navegador, con ejemplos de payload generados automáticamente desde los DTOs.

También puedes exportar el contrato completo como OpenAPI para importar en Postman/Insomnia:
```bash
curl http://localhost:3999/api/docs-json > openapi.json
```
