# TAP Terminal — Examen de admisión (Área de Desarrollo)

Sistema de administración de **productos, usuarios y perfiles** con control de acceso por secciones, bitácora de cambios y exportación a PDF/Excel.

> Estado actual: backend y frontend completos: **autenticación, recuperación de contraseña, "Mi cuenta", permisos por sección, productos, perfiles, usuarios, bitácora y exportaciones PDF/Excel** (ver [Checklist](#checklist-del-pdf)), con pruebas Feature y CI en GitHub Actions. Pendiente opcional: Swagger.

## Documentación

| Parte | Contenido |
|---|---|
| **[Backend](backend/README.md)** | Instalación, variables de entorno, seeder, convenciones de la API y **detalle de cada endpoint con todas sus respuestas** |
| **[Frontend](frontend/README.md)** | Instalación, estructura, rutas y permisos, sesión, manejo de errores, modales, componentes compartidos y estado de las pantallas |
| [Postman](docs/postman/) | Colección v2.1 y environment local ([cómo importarla](backend/README.md#colección-de-postman)) |

**Inicio rápido:**

1. Sigue la [instalación del backend](backend/README.md#instalación) y levántalo con `php artisan serve`.
2. Sigue la [instalación del frontend](frontend/README.md#instalación) (`npm install` y `npx ng serve`).
3. Abre `http://localhost:4200` y entra con el usuario de prueba `admin@tapterminal.test` / `Admin123*`.

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Laravel 11 · PHP 8.2 |
| Base de datos | MongoDB Atlas · `mongodb/laravel-mongodb` 5.x |
| Autenticación | Laravel Sanctum 4 (tokens Bearer) |
| Exportaciones | `barryvdh/laravel-dompdf` (PDF) · `maatwebsite/excel` (Excel) |
| Correo | SMTP de Gmail (envío real) · Mailtrap Email Sandbox como alternativa |
| Frontend | Angular 19 · TypeScript 5 · Angular Material 19 |
| Documentación de API | Postman (colección v2.1) |

## Estructura del repositorio

```
/backend        -> API Laravel 11 (ver backend/README.md)
/.github        -> workflow de CI (GitHub Actions)
/frontend       -> App Angular 19 (ver frontend/README.md)
/docs/postman   -> colección y environment de Postman
/docs/notas     -> notas de estudio de las decisiones técnicas
/docs/diseño    -> referencias visuales de pantallas y modales
README.md
```

---

## Modelo de datos (MongoDB)

| Colección | Descripción |
|---|---|
| `users` | Usuarios del sistema; guarda sus perfiles en `profile_ids` |
| `profiles` | Perfiles; guarda sus secciones en `sections` |
| `sections` | Catálogo de secciones (`productos`, `usuarios`, `perfiles`, `bitacora`) |
| `products` | Productos (nombre, marca, precio) |
| `audit_logs` | Bitácora: estado anterior y nuevo de cada cambio |
| `counters` | Consecutivos para los códigos legibles |
| `personal_access_tokens` | Tokens de Sanctum |

### Ejemplos de documentos

**users**
```json
{
  "_id": ObjectId("6751f0c2a1b2c3d4e5f60002"),
  "code": "USR-0001",
  "name": "Administrador",
  "email": "admin@tapterminal.test",
  "password": "$2y$12$...",
  "phone": "+5215512345678",
  "photo": "users/9fQ2kV7rTzL1mXc4bN8sH0aWdE6yUoPi3jKg5RtA.jpg",
  "profile_ids": ["6751f0c2a1b2c3d4e5f60001"],
  "created_at": ISODate("2026-12-05T18:30:00Z"),
  "updated_at": ISODate("2026-12-05T18:30:00Z")
}
```

**profiles**
```json
{
  "_id": ObjectId("6751f0c2a1b2c3d4e5f60001"),
  "code": "PRF-0001",
  "name": "Administrador",
  "sections": ["productos", "usuarios", "perfiles", "bitacora"],
  "created_at": ISODate("2026-12-05T18:30:00Z")
}
```

**products**
```json
{
  "_id": ObjectId("6751f0c2a1b2c3d4e5f60010"),
  "code": "PRD-0001",
  "name": "Sketchbook A5 papel marfil",
  "brand": "Canson",
  "price": 189.0,
  "created_at": ISODate("2026-12-05T18:30:00Z"),
  "updated_at": ISODate("2026-12-05T18:30:00Z")
}
```

**audit_logs**
```json
{
  "_id": ObjectId("6751f0c2a1b2c3d4e5f60050"),
  "model": "Product",
  "model_id": "6751f0c2a1b2c3d4e5f60010",
  "model_code": "PRD-0001",
  "action": "updated",
  "changed_fields": ["price"],
  "before": { "name": "Sketchbook A5 papel marfil", "brand": "Canson", "price": 189.0 },
  "after":  { "name": "Sketchbook A5 papel marfil", "brand": "Canson", "price": 199.0 },
  "user_id": "6751f0c2a1b2c3d4e5f60002",
  "user_name": "Administrador",
  "created_at": ISODate("2026-12-05T19:20:00Z")
}
```

**sections**
```json
{ "_id": ObjectId("..."), "key": "productos", "name": "Productos" }
```

**counters**
```json
{ "_id": "users", "seq": 1 }
```

> En `users.photo` se guarda solo la **ruta relativa** dentro del disco `public` (`users/xxxx.jpg`), no la URL completa. La URL (`photo_url`) la arma el `UserResource` con `APP_URL`, así no hay que migrar datos si cambia el dominio.

### ¿Por qué arreglos embebidos y no tablas intermedias?

- Las relaciones usuario → perfiles y perfil → secciones son **pocas y acotadas** (un usuario tiene unos cuantos perfiles; un perfil, unas cuantas secciones). Embeberlas no hace crecer el documento sin límite.
- El caso de uso principal es **leer**: "¿a qué secciones puede entrar este usuario?". Con arreglos embebidos se resuelve en **dos consultas** (usuario → perfiles), sin *joins* ni colecciones pivote.
- En `profiles.sections` se guarda la **clave legible** de la sección (`"productos"`) en vez del `_id`. Así el middleware compara directamente contra el parámetro de la ruta (`section:productos`).
- Se guardan como **arreglos nativos de BSON** (sin el cast `array` de Eloquent, que los convertiría en texto JSON). Así se pueden consultar con `whereIn` o `$in`.

### Códigos autogenerados

Usuarios, perfiles y productos reciben un código legible (`USR-0001`, `PRF-0001`, `PRD-0001`). Se generan con la colección `counters` y una operación atómica `findOneAndUpdate` + `$inc`, así dos altas simultáneas nunca reciben el mismo código.

---

## Sistema de permisos (perfiles → secciones)

1. Un **usuario** tiene uno o varios perfiles (`profile_ids`).
2. Cada **perfil** tiene una lista de claves de sección (`sections`).
3. Las secciones del usuario son la unión, sin repetir, de las de todos sus perfiles.
4. **Backend:** el middleware `section:<clave>` responde **403** si el usuario no tiene la sección. Siempre va después de `auth:sanctum`, para que primero se valide la sesión (401) y luego el permiso (403).
5. **Frontend:** el login y `GET /auth/me` devuelven las secciones del usuario. Con ellas:
   - el **menú** solo muestra las secciones permitidas;
   - el **`sectionGuard`** bloquea la entrada por URL a una sección sin permiso (redirige al inicio);
   - si aun así llega un 403 de la API, el interceptor muestra el modal "Sin permiso".

   El frontend solo oculta; quien protege los datos es el middleware del backend ([detalle](frontend/README.md#rutas-y-permisos)).

---

## Bitácora

Cada alta, cambio o baja de **productos, perfiles y usuarios** queda registrada en `audit_logs` con el estado **anterior** (`before`) y el **actual** (`after`), para poder compararlos.

**Cómo funciona:**

1. Los modelos usan el trait **`Auditable`**, que se engancha a los eventos de Eloquent `created`, `updated` y `deleted`.
2. En `updated`, `getOriginal()` todavía tiene los valores de antes de guardar y `getAttributes()` los nuevos. Se guardan los dos, junto con `changed_fields` (los campos que cambiaron).
3. Si lo único que cambió fue `updated_at`, no se registra nada.
4. Se guarda quién hizo el cambio: `user_id` y `user_name`, del usuario del token. Desde el seeder o la consola queda en `null`. En la **recuperación de contraseña** la ruta es pública (no hay token): el modelo usa `auditAs('password_reset', actor: $user)` para registrar al propio usuario como autor y una acción propia.
5. **La contraseña y el `remember_token` nunca se guardan.** Si la contraseña cambia, `after.password` queda como `"[actualizada]"`, sin el hash.
6. Si cambia la foto de un usuario, la bitácora guarda la ruta anterior y la nueva (`photo`). El archivo anterior sí se borra del disco.

| `action` | `before` | `after` |
|---|---|---|
| `created` | `null` | documento creado |
| `updated` | estado anterior | estado nuevo |
| `password_reset` | estado anterior | estado nuevo con `"password": "[actualizada]"` (recuperación de contraseña) |
| `deleted` | último estado | `null` |

Además de la bitácora, cada recuperación exitosa deja una línea informativa en `storage/logs/laravel.log` con solo el `user_id` (`Recuperación de contraseña {"user_id":"..."}`). No incluye el correo ni la contraseña.

Se consulta con `GET /api/audit-logs`, con filtros por `model` y `model_id` y paginación ([detalle](backend/README.md#get-audit-logs)). Solo pueden verla los perfiles con la sección `bitacora`.

---

## Checklist del PDF

### Autenticación
- [x] Login / Logout *(backend)*
- [x] Login / Logout *(frontend)*
- [x] Recuperación de contraseña: valida que el usuario exista y envía credenciales al correo registrado *(backend)*
- [x] Pantalla de recuperación de contraseña *(frontend)*
- [x] "Mi cuenta": editar nombre, teléfono, foto y contraseña propios *(backend y frontend)*

### Productos
- [x] Listado (Código, Nombre, Precio, Fecha `DD/MM/YYYY HH:MM`) *(backend)*
- [x] Acciones: Editar, Eliminar, Ver *(backend)*
- [x] Descarga PDF y Excel *(backend)*
- [x] Alta con código autogenerado y validaciones *(backend)*
- [x] Edición parcial (`PATCH`, campos opcionales) *(backend)*
- [x] Pantalla: tabla con orden por columna y paginación, buscador, Ver / Editar / Eliminar, alta en modal con validaciones y descarga PDF/Excel *(frontend)*

### Usuarios
- [x] Listado (Código, Usuario, Nombre, Fecha `DD/MM/YYYY HH:MM`) *(backend)*
- [x] Acciones: Editar, Eliminar, Detalle (Usuario, Nombre, Teléfono, Foto, Perfiles relacionados) *(backend)*
- [x] Descarga PDF y Excel *(backend)*
- [x] Alta: código autogenerado, foto requerida, correo único, teléfono con código de país *(backend)*
- [x] Contraseña aleatoria enviada por correo al crear el usuario *(backend)*
- [x] Edición parcial (`PATCH`, campos opcionales) y cambio de foto en su propio endpoint *(backend)*
- [x] Pantalla: tabla con perfiles, orden por columna y paginación, buscador, Detalle / Editar / Eliminar, alta con foto y descarga PDF/Excel *(frontend)*

### Perfiles
- [x] Listado (Código, Nombre, Fecha) *(backend)*
- [x] Acciones: Editar, Eliminar, Detalle con secciones relacionadas *(backend)*
- [x] Descarga PDF y Excel *(backend)*
- [x] Edición parcial (`PATCH`, campos opcionales) *(backend)*
- [x] Pantalla: tabla con orden por columna y paginación, buscador, detalle en modal con secciones, Editar / Eliminar y descarga PDF/Excel *(frontend)*

### Consideraciones adicionales
- [x] Accesos por sección: middleware en backend
- [x] Accesos por sección: guards y menú en frontend
- [x] Contraseñas hasheadas (cast `hashed` → bcrypt)
- [x] Validación con FormRequest *(login, recuperación, productos, perfiles, usuarios y Mi cuenta)*
- [x] Validación con Reactive Forms *(login, recuperación, productos, perfiles, usuarios y Mi cuenta)*, con los errores 422 del backend en cada campo
- [x] Bitácora (trait `Auditable` → `audit_logs`) *(backend)*
- [x] Pantalla de bitácora: filtro por módulo, paginación y comparación anterior/actual en modal *(frontend)*

### Extras
- [x] Pruebas Feature con PHPUnit sobre una base `tap_test` ([cómo correrlas](backend/README.md#pruebas-y-ci))
- [x] CI con GitHub Actions: Pint, pruebas del backend y build del frontend
- [ ] Swagger

---

## Decisiones técnicas

| Decisión | Justificación |
|---|---|
| **Laravel 11** aunque ya no recibe parches de seguridad (`composer audit` reporta avisos del framework) | Lo pide el PDF de forma explícita. En un proyecto real se usaría la versión con soporte vigente. |
| **MongoDB con `mongodb/laravel-mongodb`** | Lo pide el PDF; permite usar Eloquent sobre colecciones. |
| `User` hereda de **`MongoDB\Laravel\Auth\User`** | Agrega el manejo de `_id` y tipos BSON; el `User` base de Laravel está pensado para SQL. |
| **Modelo `PersonalAccessToken` propio** | Sanctum guarda los tokens en una tabla SQL por defecto; así se guardan en MongoDB. |
| **Códigos legibles** con `counters` + `$inc` atómico | Contar documentos no es seguro con altas simultáneas; el incremento atómico sí. |
| El trait **`HasAutoCode`** asigna el código en el evento `creating` | Reutilizable: cada modelo solo define su `CODE_PREFIX`. |
| **Índices únicos** en `users.email`, en los `code`, en `sections.key` y en `profiles.name` | La unicidad la garantiza la base, no solo la validación: dos peticiones simultáneas pueden pasar el FormRequest, pero solo una se inserta. |
| **Índices en `audit_logs`:** compuesto `(model, model_id, created_at desc)` y `created_at desc` | La bitácora filtra por modelo y documento y ordena por fecha; sin filtros solo ordena por fecha. Sin índices, Mongo recorre toda la colección, que crece con cada cambio. Van en una migración nueva porque la primera ya se ejecutó. |
| Sesión y caché con el driver **`file`** | No hay base SQL; la API es *stateless* con tokens Bearer. |
| **`throttle:5,1`** en el login | Mitiga ataques de fuerza bruta. |
| **Tokens con expiración de 8 horas** (`SANCTUM_EXPIRATION=480`) | Por defecto Sanctum emite tokens que nunca vencen; si uno se filtra, sirve para siempre. 8 horas cubren una jornada de trabajo. Al vencer, la API responde 401 y el interceptor del frontend manda al login. El logout sigue revocando el token al momento. |
| **Limpieza diaria de tokens vencidos** (`sanctum:prune-expired --hours=24` en `routes/console.php`) | Un token vencido ya no autentica, pero sigue guardado. Sin limpieza, `personal_access_tokens` crece con cada login. Se conservan 24 horas por si hay que revisar algo. |
| Sin redirección para usuarios no autenticados (`redirectGuestsTo`) | Es una API sin rutas web: siempre responde 401 en JSON en lugar de intentar redirigir a una página de login (que daba 500). |
| Errores en JSON para `api/*` | Respuestas de error consistentes (401, 403, 404, 422, 500) para el frontend. |
| El login responde el mismo mensaje si el correo no existe o si la contraseña es incorrecta | No revela qué correos están registrados. |
| **Precio "máximo 3 dígitos"** = hasta `999.99` (3 enteros, 2 decimales) | El PDF no aclara si cuentan los decimales. Esta es la interpretación más útil para precios; el mensaje de error dice "máximo 3 dígitos". |
| **El precio viaja como número y se formatea en el frontend** (`"price": 189` → `189.00` con `DecimalPipe` `number:'1.2-2'`) | En JSON un número no conserva ceros a la derecha (`189` y `189.00` son el mismo valor). Mandarlo como texto (`"189.00"`) obligaría al frontend a convertirlo para ordenar o sumar, y mezclaría presentación con datos. La API entrega el dato; cada salida decide cómo mostrarlo, igual que en las exportaciones (Excel con formato `0.00`, PDF con `number_format`). |
| **Bitácora con un trait (`Auditable`)** en lugar de un Observer por modelo | La lógica es la misma para todos los modelos; con el trait basta agregar `use Auditable` a cada uno. |
| Recuperación de contraseña en la bitácora como **`password_reset`**, con el propio usuario como autor | Sin esto aparecía como un `updated` sin autor (`user_id: null`), igual que un cambio del seeder. Así se distingue de una edición hecha por un administrador. `auditAs()` cambia solo el siguiente registro y reutiliza la lógica del trait (`before`/`after`, contraseña excluida). |
| **Log informativo** (`Log::info`) en la recuperación, con solo el `user_id` | Es una traza operativa para soporte ("¿se ejecutó la recuperación?"). Nunca se escribe el correo ni la contraseña en los logs: la contraseña viaja solo por correo. |
| La bitácora guarda **`user_name`** además de `user_id` | Desnormalización intencional: el registro sigue siendo legible aunque el usuario se borre o cambie de nombre, y no hace falta consultar `users` al listar. |
| La bitácora **excluye la contraseña** | Nunca se guarda un hash en otra colección; solo se indica que cambió. |
| **No se puede borrar un perfil con usuarios asignados** (409 Conflict) | Evita usuarios con `profile_ids` que apuntan a perfiles inexistentes; sin llaves foráneas, la integridad se valida en el código. |
| Nombre de perfil **único** | Evita perfiles duplicados que confundan al asignarlos a usuarios. |
| Sección `bitacora` con su propio permiso | La bitácora muestra datos de todos los módulos; se controla quién puede verla. |
| `GET /sections` protegida con `section:perfiles` | Solo se usa al crear o editar perfiles. |
| **`APP_DEBUG=false`** por defecto en `.env.example` | Con `true`, los errores exponen la clase de la excepción, rutas del servidor y el `trace`. Solo se activa en local para depurar. |
| **Mensajes de la API en español:** `APP_LOCALE=es` con las traducciones de `laravel-lang/common` en `lang/es`, más `attributes()` en los FormRequest para los campos sin traducción (`marca`, `secciones`, `perfiles`) | Evita respuestas mezcladas inglés/español. Los archivos de `lang/` se versionan y se excluyen de Pint (`pint.json`) porque los regenera `php artisan lang:update`. |
| **401, 404, 429 y 500 con mensaje propio** (`render` y `respond` en `bootstrap/app.php`) | El 404 por defecto incluye la clase del modelo (`App\Models\Product`), que es un detalle interno. El 429 conserva la cabecera `Retry-After`. El 500 se maneja en `respond` (sobre la respuesta final) para cubrir cualquier excepción sin interceptar validaciones ni otros códigos; con `APP_DEBUG=true` deja el detalle para depurar. |
| **Contraseña generada por la API** al crear un usuario (`Str::password(12)`), guardada con bcrypt y enviada por correo (`UserCredentialsMail`) | El PDF no pide la contraseña en el alta. Así el administrador nunca la conoce y **nunca viaja en la respuesta de la API**. El mismo Mailable se reutiliza en la recuperación de contraseña. |
| Si falla el envío del correo, el usuario **sí se crea** (se registra el error con `report()`) | El alta ya se guardó; responder 500 haría pensar que no se creó. El usuario puede pedir otra contraseña con "recuperar contraseña". |
| **Foto obligatoria al crear y opcional al editar**; `jpg`, `jpeg`, `png` o `webp`, máx. 2 MB, en el disco `public` (`storage/app/public/users`) | Al reemplazarla o eliminar al usuario se borra el archivo anterior para no dejar archivos huérfanos. El nombre del archivo es aleatorio (no se usa el nombre original). Requiere `php artisan storage:link`. |
| **Teléfono en formato E.164** (`^\+[1-9]\d{7,14}$`) | Es el estándar internacional: `+`, código de país y número. Antes de validar se quitan espacios y guiones para aceptar `+52 55 1234-5678`. |
| **Correo único** con `Rule::unique('mongodb.users', 'email')->ignore($id, '_id')`, además del índice único | La regla da un 422 legible; el índice garantiza la unicidad aunque dos altas lleguen al mismo tiempo. El correo se guarda en minúsculas y el login también lo normaliza, así que `Admin@TapTerminal.test` entra igual. |
| `profile_ids` opcional; cada id debe **existir** en `profiles` | Sin llaves foráneas en MongoDB, la integridad se valida en el FormRequest. El listado y el detalle devuelven `profiles: [{id, code, name}]` listo para mostrarse. |
| Edición de usuario con **`PATCH`** y campos opcionales (`sometimes`) | `PUT` significa reemplazar el recurso completo; editar un usuario casi siempre es parcial. Solo se valida y guarda lo que se envía, así el cliente no reenvía datos que no cambió y la bitácora registra solo lo que cambió. `PUT /users/{id}` apunta al mismo método (lo registra `apiResource`). |
| Edición de productos y perfiles con **`PATCH`**: `UpdateProductRequest` y `UpdateProfileRequest` heredan del request del alta y anteponen `sometimes` a cada regla | Mismo criterio que en usuarios. Al heredar, las reglas (precio máx. 3 dígitos, nombre de perfil único), los mensajes y los nombres de campo están en un solo lugar. |
| En perfiles, la regla "no cambiar las secciones de un perfil propio" solo se evalúa si llegan `sections` (`$request->has('sections')`) | Con edición parcial se puede renombrar el propio perfil sin mandar secciones; si no llegan, no hay nada que comparar. |
| La foto se cambia en su propio endpoint: **`POST /users/{id}/photo`** | PHP solo procesa `multipart/form-data` en `POST`; en `PUT`/`PATCH` el body llega vacío. Antes se usaba `POST` + `_method=PUT` con todos los campos; al separar la foto, la edición de datos queda en `PATCH` con JSON y cada request hace una sola cosa. El frontend sigue el mismo flujo: `PATCH` con los datos y, solo si se eligió una foto nueva, `POST /photo` después (en secuencia con `switchMap`, para que la última respuesta sea la más reciente). |
| **Un usuario no puede eliminarse a sí mismo** (403) | Evita quedarse sin sesión a mitad de la operación o borrar al único administrador por error. |
| **Nadie cambia sus propios permisos** (403): ni sus `profile_ids` ni las secciones de un perfil que tiene asignado | Sin esto, quien tiene la sección `usuarios` podría asignarse el perfil Administrador, y quien tiene `perfiles` podría agregarse secciones o quitárselas al perfil Administrador y dejar el sistema sin acceso. Con la regla, quien edita siempre conserva sus propios permisos. Se comparan los conjuntos (sin importar el orden) para que el formulario pueda reenviar los mismos valores. Lo que queda abierto: quien administra usuarios puede dar el perfil Administrador a **otra** cuenta; eso se asume como un rol de confianza. |
| Al eliminar un usuario se **revocan sus tokens** | No quedan tokens huérfanos en `personal_access_tokens`. |
| Rutas `apiResource('users')` en el grupo `auth:sanctum` + `section:usuarios` | Mismo patrón que productos y perfiles. |
| `UpdateUserRequest` y `UpdateUserPhotoRequest` **heredan de `StoreUserRequest`** | La edición toma todas las reglas del alta menos la foto y les antepone `sometimes` (`Arr::except`); el cambio de foto toma solo la regla de la foto (`Arr::only`). Las reglas y los mensajes en español viven en un solo lugar. |
| Lógica de usuarios en **`UserService`** | El controlador queda delgado; la foto, la contraseña y el correo se prueban y reutilizan desde un solo lugar (se inyecta por constructor). |
| `profiles` también en el listado, **precargados con `User::withProfiles()`** | La tabla muestra el perfil de cada usuario. `profiles()` hace una consulta por usuario (N+1); `withProfiles()` junta todos los `profile_ids`, trae esos perfiles en **una sola consulta** (`whereIn`) y le asigna a cada usuario los suyos con `setRelation()`. `profiles()` usa los precargados si existen, así que detalle, login y `/auth/me` no cambian. |
| **"Mi cuenta" en endpoints propios** (`PUT /auth/me`, `POST /auth/me/photo`, `PUT /auth/me/password`) en lugar de reutilizar `PUT /users/{id}` | `/users/{id}` exige la sección `usuarios`: alguien con perfil "Consulta" no podría editarse, y quitar ese permiso dejaría editar a cualquiera. Estas rutas solo piden sesión y siempre actúan sobre `$request->user()` (no reciben `id`). `UpdateAccountRequest` solo acepta `name` y `phone`: el correo (usuario de acceso) y los perfiles los cambia un administrador. Reutilizan `UserService`, así que quedan en la bitácora. |
| **Cambio de contraseña** pide la actual (`current_password:sanctum`), confirmación y que sea distinta; mín. 8 con letras y números | Si alguien toma una sesión abierta, no puede cambiar la contraseña sin conocer la actual. Al cambiarla se **revocan los demás tokens** (la sesión actual sigue) y se limita a `throttle:5,1` para que no se pueda adivinar la actual por fuerza bruta. |
| Correos por **SMTP** y no con `MAIL_MAILER=log` | Con `log` el correo completo, contraseña incluida, quedaba en texto plano en `storage/logs/laravel.log`: la única forma de conocerla era leer logs, que es mala práctica. |
| **Mailtrap para desarrollar → Gmail SMTP para entrega real**; Mailtrap se conserva como alternativa | El PDF pide enviar las credenciales al correo, pero no indica con qué servicio. Durante el desarrollo se usó el **Email Sandbox de Mailtrap**: atrapa los correos en una bandeja de pruebas y no los entrega a nadie, así que no hay riesgo de mandar correos reales por error. Eso sirve para desarrollar, pero en una demo quien recupera su contraseña nunca la recibe. Por eso se pasó a **Gmail SMTP** con contraseña de aplicación: es gratis, no necesita dominio propio (Mailtrap Email Sending sí) y la contraseña de aplicación se revoca sin tocar la de la cuenta; se usa una cuenta dedicada al proyecto. Mailtrap sigue documentado (bloque comentado en `.env.example` y `backend/README.md` → Correo) para quien prefiera probar sin enviar correos reales. Cambiar de uno a otro es solo el `.env`, no el código. |
| **Correo con el diseño de la app**: tablas y estilos en línea, botón **Iniciar sesión** hacia `FRONTEND_URL/login` | Los clientes de correo ignoran casi todo el CSS externo, así que los colores del front se repiten en línea. La URL del botón sale de `config('app.frontend_url')` y el Mailable la pasa a la vista, así la plantilla no arma URLs. |
| **Recuperación de contraseña con contraseña temporal** (`POST /auth/forgot-password`) | El PDF pide "validar que el usuario existe" y "enviar credenciales al correo registrado". Se genera una contraseña nueva (`Str::password(12)`), se envía con `UserCredentialsMail` y se guarda con bcrypt. |
| La recuperación responde **422 si el correo no está registrado** (`Rule::exists` en `ForgotPasswordRequest`) | El PDF pide "validar que el usuario existe", y el usuario necesita saber si escribió mal su correo. Contra: permite saber qué correos están registrados (enumeración). Se mitiga con `throttle:3,1`, que limita las pruebas a 3 correos por minuto por IP. El login sí mantiene el mensaje genérico, porque ahí revelar el correo facilita adivinar contraseñas. |
| En la recuperación, **primero se envía el correo y después se guarda** la contraseña; si el envío falla responde **503** | Si el envío falla, la contraseña actual sigue funcionando y el usuario no queda bloqueado; el error se registra con `report()`. Se responde 503 (servicio no disponible) y no 200, porque decir "te enviamos tu contraseña" sin haberla enviado deja al usuario esperando un correo que no va a llegar. `UserService` devuelve `true`/`false` y el controlador elige el código: el servicio no depende de HTTP. |
| Al recuperar la contraseña se **revocan todos los tokens** del usuario | Cierra las sesiones abiertas con la contraseña anterior. |
| **`throttle:3,1`** en la recuperación | La ruta es pública y cambia la contraseña de quien tenga ese correo; limitarla evita que se abuse de ella para enviar correos o bloquear usuarios. |
| **Exportaciones genéricas:** un `ExportService`, una clase `TableExport` (Excel) y una vista `exports.table` (PDF) para los tres módulos | Cada controlador solo declara sus columnas; agregar un módulo nuevo es un método de ~10 líneas. Es la "clase genérica" que pide el examen. |
| Columnas como **closures** (`encabezado => fn ($modelo) => valor`) en lugar de reutilizar los API Resources | Cada módulo decide el formato de cada celda. `UserResource` incluiría `profiles` en esta ruta (una consulta extra por usuario) y el archivo solo necesita las columnas del listado. |
| Rutas `GET /{módulo}/export/{format}` con `whereIn('format', ExportService::FORMATS)` | Un método por módulo para ambos formatos; la ruta hereda el permiso `section:<módulo>` del listado. Un formato no soportado no coincide con la ruta (404) sin llegar al controlador. La lista de formatos vive en un solo lugar. |
| PDF con fuente **DejaVu Sans** | Viene con dompdf y soporta acentos y ñ ("Código", "Fecha de creación"). |
| En Excel el precio se exporta **como número** | Se puede sumar, ordenar y filtrar en la hoja. |
| `login` y `me` devuelven el usuario con **`UserResource`** | Mismo formato que `GET /users/{id}` (`photo_url`, `profiles`, fechas `d/m/Y H:i`); nunca expone `password` ni rutas internas del disco. |
| **Frontend: componentes standalone** y rutas con `loadComponent` | Es el estándar de Angular 19: cada componente declara lo que usa, sin `NgModule`. Cada pantalla se descarga solo cuando el usuario entra. |
| Pantallas protegidas como **hijas del `ShellComponent`** | Heredan la barra lateral y el `authGuard` sin repetirlo en cada ruta; cada una agrega su `sectionGuard` con `data: { section }`. |
| Sesión con **signals** (`user`, `sections`) y menú con `computed()` | El menú, los guards y la cabecera leen la misma fuente; al iniciar o cerrar sesión se actualizan solos, sin suscripciones manuales. |
| **Token Bearer en `localStorage`** | Es lo que pide el examen (Sanctum con tokens Bearer) y sobrevive a recargas. Riesgo: un XSS podría leerlo. Se mitiga con la expiración de 8 horas, la revocación en el logout y el escape automático de Angular en las plantillas. La alternativa (cookies `httpOnly` con la autenticación SPA de Sanctum) exige mismo dominio y CSRF. |
| La sesión se **recupera con `GET /auth/me`** al recargar | Al recargar, las signals se pierden y el token no. El guard pide el usuario y las secciones actuales; si un administrador cambió los permisos, se aplican en la siguiente recarga. |
| **Dos interceptores funcionales:** uno agrega el token y otro maneja errores | Cada uno hace una sola cosa. El de errores centraliza 401 (login), 403 y 5xx (modal); los 422 se dejan a cada formulario. |
| **`AlertService` sobre `MatDialog`** para avisos y confirmaciones (una alerta a la vez) | Un solo modal con la misma API en toda la app (`showAlert({ title, text, icon, theme, onConfirm })`). `MatDialog` aporta overlay, ESC, foco y accesibilidad. Reemplaza los snackbars y el diálogo de confirmación propio. |
| **Validación doble:** Reactive Forms en el frontend y FormRequest en el backend; los 422 se pintan en cada campo (`applyServerErrors`) | El frontend da respuesta inmediata; el backend es la fuente de verdad (por ejemplo, el correo único solo lo puede validar la API). |
| Precio validado en el frontend con `^\d{1,3}(\.\d{1,2})?$` | Es la misma regla que el backend (`max:999.99`, `decimal:0,2`): el usuario ve el error antes de enviar. |
| **Login y recuperación con el diseño de la app** (`<app-auth-layout>` + clases globales `.field`, `.input`, `.btn`) en lugar de `mat-form-field` | `mat-form-field` trae el aspecto de Material (etiqueta flotante, contorno propio), distinto a los formularios de los modales. Con las mismas clases globales, las pantallas públicas se ven igual que el resto. El panel amarillo repite la barra lateral y los íconos del menú. Login y recuperación comparten el layout por `<ng-content>` y la misma hoja de estilos, así no se repite HTML. |
| Alta y edición **en modal** (`MatDialog`) en lugar de una ruta por formulario | El usuario no pierde la tabla de vista y al guardar solo se recarga el listado. El detalle de perfiles en modal lo pide el PDF; se aplicó el mismo patrón a todos los módulos. |
| **Componente `<app-modal>`** (`shared/components/modal`) como estructura de todos los modales, con `size` (`sm`…`xxl`), `eyebrow`, `title`, `subtitle`, `hideClose`, `footerLine` y `closeDisabled`; cuerpo por `<ng-content>` y botones por `<ng-container modal-actions>` | Encabezado, botón de cerrar, scroll y pie iguales en todos los modales, y el tamaño se decide en la plantilla (`dialogRef.updateSize()`), no en cada `dialog.open()`. `MatDialog` sigue dando overlay, ESC, foco y apilado. Lo que va dentro (`.field`, `.input`, cajas) vive en `styles.scss` porque el CSS encapsulado de un componente no alcanza el contenido proyectado. |
| **Tema claro de Material** (`mat.theme` en `styles.scss`) en lugar del prediseñado `cyan-orange` | El prediseñado es oscuro y pintaba modales e inputs en negro. Con el tema propio se usa la paleta amarilla de la marca y se quita el tope de 560px de M3 para que `<app-modal size="xl">` funcione. |
| **`<app-stat-card>`** compartido para las tarjetas de resumen | Las cuatro pantallas usan el mismo componente (`label`, `value`, `hint`, `highlight`, `loading`); `highlight` usa `booleanAttribute` para escribirse sin valor. |
| **Skeletons** en lugar de textos "Cargando…" | `<app-skeleton>` y `<app-table-skeleton>` dibujan la forma del contenido mientras llega (tablas, tarjetas, secciones del perfil, detalle y edición de usuario); se evita el salto de diseño y la animación se desactiva con `prefers-reduced-motion`. |
| **Estado de descarga y guardado en botones** | Las descargas PDF/Excel, guardar y eliminar muestran un spinner (`.is-loading`) y se deshabilitan hasta terminar (`finalize`), así no se lanzan peticiones dobles. |
| **Buscador en el navegador** (signal `search` + `computed` `filtered`) en productos, usuarios y perfiles; no en bitácora | Esas listas ya llegan completas, así que filtrar en el cliente es inmediato y no toca la API. La bitácora está paginada en el backend: filtrar en el cliente solo buscaría en la página actual, por eso se deja para un `?search=` en la API. |
| Descargas con `responseType: 'blob'` y `observe: 'response'`, con `Content-Disposition` expuesto en CORS | El archivo conserva el nombre que genera el backend (`productos-20261207-012621.pdf`). Sin exponer el header, el navegador no deja leerlo y se usa un nombre de respaldo. |
| **Pendiente (si da tiempo):** recuperación con código o enlace de un solo uso | Lo ideal es enviar un código o enlace temporal y que el usuario elija su nueva contraseña (o forzar el cambio de la temporal al iniciar sesión). Se dejó la contraseña temporal porque es lo que pide el PDF ("enviar credenciales al correo"). |
| **Orden y paginación en el navegador** (productos, usuarios y perfiles) con signals: `filtered → sorted → paged`, cada uno un `computed` | Las listas llegan completas, igual que para el buscador. Ordenar va **antes** de paginar para ordenar todos los resultados y no solo la página visible. Buscar u ordenar regresa a la página 1. |
| **Paginador propio `<app-pager>`** en lugar de `MatTableDataSource` + `MatPaginator` | Las tablas son HTML propio con el diseño de la app ("Mostrando 1–8 de N", Anterior 1 2 3 Siguiente). `MatPaginator` trae su propio aspecto y `MatTableDataSource` es la API previa a signals; con tres `computed` se obtiene lo mismo con menos código. El pager solo recibe `total` y `[(page)]` (`model`), así que sirve para cualquier listado. |
| **`TableSort`**: clase con signals que cada listado crea con `new` (no un servicio) | El orden es estado de cada tabla, no de la app. Ciclo asc → desc → sin orden (vuelve al orden de la API). Textos con `Intl.Collator('es')` (acentos y mayúsculas; `numeric` para los códigos), precios como número y fechas `DD/MM/YYYY HH:MM` convertidas a timestamp: como texto, `07/12` quedaría antes de `25/11`. `aria-sort` en el `<th>` sirve al lector de pantalla y pinta la flecha por CSS. |
| Sin orden por columna en **Perfil** (usuarios) ni en la **bitácora** | Un usuario puede tener varios perfiles: no hay un solo valor que ordenar. La bitácora pagina en el backend: ordenar en el navegador solo ordenaría la página actual. |
| **Pendiente (si da tiempo):** filtros, orden y paginación en la API (`?search=&sort=&direction=&page=&per_page=`) | Solo haría falta con miles de registros. Con `laravel-mongodb` se traduce a `where` con regex, `orderBy` y `paginate` (como en la bitácora); los campos de orden deben venir de una lista permitida. |
| **Pendiente (si da tiempo):** exportar por negociación de contenido (`GET /products` con `Accept: application/pdf` o `.xlsx`) | Un solo endpoint por recurso: el listado y sus descargas son representaciones del mismo recurso, sin rutas extra. Se usó `/{módulo}/export/{format}` por ser más fácil de probar y descargar desde un enlace; ambas formas pueden convivir. |

---

## Control de versiones (Git)

Los commits siguen **[Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/)**: un prefijo indica el tipo de cambio y la descripción va en español, en minúsculas y en presente.

```
<tipo>: <descripción corta>

<cuerpo opcional: qué cambió y por qué, en viñetas>
```

| Tipo | Cuándo se usa | Ejemplo en este repo |
|---|---|---|
| `feat` | Funcionalidad nueva | `feat: CRUD de productos con código autogenerado` |
| `fix` | Corrección de un error | `fix: corregido modelo Section, Auth User de MongoDB y cast array en Profile` |
| `docs` | Solo documentación (README, Postman, PHPDoc) | `docs: endpoint forgot-password en Postman y README` |
| `refactor` | Cambia el código sin cambiar el comportamiento | `refactor: login y me devuelven el usuario con UserResource` |
| `chore` | Configuración, dependencias, tareas de mantenimiento | `chore: proyecto Laravel para TAP con conexión a MongoDB Atlas` |
| `style` | Formato sin cambios de lógica (por ejemplo, `pint`) | `style: formato PSR-12 con pint` |
| `test` | Pruebas nuevas o corregidas | `test: pruebas feature de autenticación` |
| `ci` | Integración continua (GitHub Actions) | `ci: workflow de pruebas del backend` |

**Reglas del repo**

- Un commit por paso o módulo terminado y probado.
- Nunca se suben `.env`, credenciales ni fotos subidas (`storage/app/public/users`): están en `.gitignore`; `.env.example` lleva solo valores de ejemplo.
- Antes de cada commit del backend: `./vendor/bin/pint --test` (PSR-12).

**Comandos (PowerShell)**

```powershell
git status                      # revisar qué se va a subir
git add -A                      # o archivos específicos para separar commits
git commit -m "feat: descripción" -m "- detalle 1
- detalle 2"
git push origin master
```

Para separar cambios en varios commits, agrega solo los archivos de cada grupo (`git add <archivos>`) y haz commit antes de agregar el siguiente.
