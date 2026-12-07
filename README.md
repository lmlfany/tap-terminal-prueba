# TAP Terminal — Examen de admisión (Área de Desarrollo)

Sistema de administración de **productos, usuarios y perfiles** con control de acceso por secciones, bitácora de cambios y exportación a PDF/Excel.

> Estado actual: backend con **autenticación, recuperación de contraseña, permisos por sección, productos, perfiles, usuarios, bitácora y exportaciones PDF/Excel**. Falta el frontend (ver [Checklist](#checklist-del-pdf)).

## Documentación

| Parte | Contenido |
|---|---|
| **[Backend](backend/README.md)** | Instalación, variables de entorno, seeder, convenciones de la API y **detalle de cada endpoint con todas sus respuestas** |
| Frontend | *Pendiente* |
| [Postman](docs/postman/) | Colección v2.1 y environment local ([cómo importarla](backend/README.md#colección-de-postman)) |

**Inicio rápido:** sigue la [instalación del backend](backend/README.md#instalación) y entra con el usuario de prueba `admin@tapterminal.test` / `Admin123*`.

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Laravel 11 · PHP 8.2 |
| Base de datos | MongoDB Atlas · `mongodb/laravel-mongodb` 5.x |
| Autenticación | Laravel Sanctum 4 (tokens Bearer) |
| Exportaciones | `barryvdh/laravel-dompdf` (PDF) · `maatwebsite/excel` (Excel) |
| Correo | Mailtrap Email Sandbox (SMTP) |
| Frontend | Angular 19 · TypeScript 5 *(pendiente)* |
| Documentación de API | Postman (colección v2.1) |

## Estructura del repositorio

```
/backend        -> API Laravel 11 (ver backend/README.md)
/frontend       -> App Angular 19 (pendiente)
/docs/postman   -> colección y environment de Postman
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
5. **Frontend** *(pendiente)*: un guard por sección y un menú que solo muestra las secciones permitidas.

---

## Bitácora

Cada alta, cambio o baja de **productos, perfiles y usuarios** queda registrada en `audit_logs` con el estado **anterior** (`before`) y el **actual** (`after`), para poder compararlos.

**Cómo funciona:**

1. Los modelos usan el trait **`Auditable`**, que se engancha a los eventos de Eloquent `created`, `updated` y `deleted`.
2. En `updated`, `getOriginal()` todavía tiene los valores de antes de guardar y `getAttributes()` los nuevos. Se guardan los dos, junto con `changed_fields` (los campos que cambiaron).
3. Si lo único que cambió fue `updated_at`, no se registra nada.
4. Se guarda quién hizo el cambio: `user_id` y `user_name`, del usuario del token. Desde el seeder o la consola queda en `null`.
5. **La contraseña y el `remember_token` nunca se guardan.** Si la contraseña cambia, `after.password` queda como `"[actualizada]"`, sin el hash.
6. Si cambia la foto de un usuario, la bitácora guarda la ruta anterior y la nueva (`photo`). El archivo anterior sí se borra del disco.

| `action` | `before` | `after` |
|---|---|---|
| `created` | `null` | documento creado |
| `updated` | estado anterior | estado nuevo |
| `deleted` | último estado | `null` |

Se consulta con `GET /api/audit-logs`, con filtros por `model` y `model_id` y paginación ([detalle](backend/README.md#get-audit-logs)). Solo pueden verla los perfiles con la sección `bitacora`.

---

## Checklist del PDF

### Autenticación
- [x] Login / Logout *(backend)*
- [ ] Login / Logout *(frontend)*
- [x] Recuperación de contraseña: valida que el usuario exista y envía credenciales al correo registrado *(backend)*

### Productos
- [x] Listado (Código, Nombre, Precio, Fecha `DD/MM/YYYY HH:MM`) *(backend)*
- [x] Acciones: Editar, Eliminar, Ver *(backend)*
- [x] Descarga PDF y Excel *(backend)*
- [x] Alta con código autogenerado y validaciones *(backend)*
- [ ] Pantallas *(frontend)*

### Usuarios
- [x] Listado (Código, Usuario, Nombre, Fecha `DD/MM/YYYY HH:MM`) *(backend)*
- [x] Acciones: Editar, Eliminar, Detalle (Usuario, Nombre, Teléfono, Foto, Perfiles relacionados) *(backend)*
- [x] Descarga PDF y Excel *(backend)*
- [x] Alta: código autogenerado, foto requerida, correo único, teléfono con código de país *(backend)*
- [x] Contraseña aleatoria enviada por correo al crear el usuario (Mailtrap) *(backend)*
- [x] Edición parcial (`PATCH`, campos opcionales) y cambio de foto en su propio endpoint *(backend)*
- [ ] Pantallas *(frontend)*

### Perfiles
- [x] Listado (Código, Nombre, Fecha) *(backend)*
- [x] Acciones: Editar, Eliminar, Detalle con secciones relacionadas *(backend)*
- [x] Descarga PDF y Excel *(backend)*
- [ ] Pantallas con detalle en modal *(frontend)*

### Consideraciones adicionales
- [x] Accesos por sección: middleware en backend
- [ ] Accesos por sección: guards y menú en frontend
- [x] Contraseñas hasheadas (cast `hashed` → bcrypt)
- [x] Validación con FormRequest *(login, productos, perfiles, usuarios)*
- [x] Bitácora (trait `Auditable` → `audit_logs`) *(backend)*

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
| **Bitácora con un trait (`Auditable`)** en lugar de un Observer por modelo | La lógica es la misma para todos los modelos; con el trait basta agregar `use Auditable` a cada uno. |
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
| `profile_ids` opcional; cada id debe **existir** en `profiles` | Sin llaves foráneas en MongoDB, la integridad se valida en el FormRequest. En el detalle se devuelve `profiles: [{id, code, name}]` listo para mostrarse. |
| Edición de usuario con **`PATCH`** y campos opcionales (`sometimes`) | `PUT` significa reemplazar el recurso completo; editar un usuario casi siempre es parcial. Solo se valida y guarda lo que se envía, así el cliente no reenvía datos que no cambió y la bitácora registra solo lo que cambió. `PUT /users/{id}` apunta al mismo método (lo registra `apiResource`). |
| La foto se cambia en su propio endpoint: **`POST /users/{id}/photo`** | PHP solo procesa `multipart/form-data` en `POST`; en `PUT`/`PATCH` el body llega vacío. Antes se usaba `POST` + `_method=PUT` con todos los campos; al separar la foto, la edición de datos queda en `PATCH` con JSON y cada request hace una sola cosa. |
| **Un usuario no puede eliminarse a sí mismo** (403) | Evita quedarse sin sesión a mitad de la operación o borrar al único administrador por error. |
| **Nadie cambia sus propios permisos** (403): ni sus `profile_ids` ni las secciones de un perfil que tiene asignado | Sin esto, quien tiene la sección `usuarios` podría asignarse el perfil Administrador, y quien tiene `perfiles` podría agregarse secciones o quitárselas al perfil Administrador y dejar el sistema sin acceso. Con la regla, quien edita siempre conserva sus propios permisos. Se comparan los conjuntos (sin importar el orden) para que el formulario pueda reenviar los mismos valores. Lo que queda abierto: quien administra usuarios puede dar el perfil Administrador a **otra** cuenta; eso se asume como un rol de confianza. |
| Al eliminar un usuario se **revocan sus tokens** | No quedan tokens huérfanos en `personal_access_tokens`. |
| Rutas `apiResource('users')` en el grupo `auth:sanctum` + `section:usuarios` | Mismo patrón que productos y perfiles. |
| `UpdateUserRequest` y `UpdateUserPhotoRequest` **heredan de `StoreUserRequest`** | La edición toma todas las reglas del alta menos la foto y les antepone `sometimes` (`Arr::except`); el cambio de foto toma solo la regla de la foto (`Arr::only`). Las reglas y los mensajes en español viven en un solo lugar. |
| Lógica de usuarios en **`UserService`** | El controlador queda delgado; la foto, la contraseña y el correo se prueban y reutilizan desde un solo lugar (se inyecta por constructor). |
| `profiles` **solo en el detalle**, no en el listado | `profiles()` hace una consulta por usuario; en el listado serían N consultas extra para datos que la tabla no muestra. |
| Correos con **Mailtrap Email Sandbox** (SMTP) en lugar de `MAIL_MAILER=log` | Con `log` el correo completo, contraseña incluida, quedaba en texto plano en `storage/logs/laravel.log`: la única forma de conocerla era leer logs, que es mala práctica. El sandbox de Mailtrap recibe el correo real por SMTP y lo atrapa en una bandeja de pruebas, sin entregarlo a buzones reales. |
| **Recuperación de contraseña con contraseña temporal** (`POST /auth/forgot-password`) | El PDF pide "validar que el usuario existe" y "enviar credenciales al correo registrado". Se genera una contraseña nueva (`Str::password(12)`), se envía con `UserCredentialsMail` y se guarda con bcrypt. |
| La recuperación responde **siempre el mismo mensaje** (200), exista o no el correo | El backend sí valida que el usuario exista y solo envía el correo en ese caso, pero la respuesta no lo revela. Evita la enumeración de usuarios, igual que el login. |
| En la recuperación, **primero se envía el correo y después se guarda** la contraseña | Si el envío falla, la contraseña actual sigue funcionando y el usuario no queda bloqueado; el error se registra con `report()`. |
| Al recuperar la contraseña se **revocan todos los tokens** del usuario | Cierra las sesiones abiertas con la contraseña anterior. |
| **`throttle:3,1`** en la recuperación | La ruta es pública y cambia la contraseña de quien tenga ese correo; limitarla evita que se abuse de ella para enviar correos o bloquear usuarios. |
| **Exportaciones genéricas:** un `ExportService`, una clase `TableExport` (Excel) y una vista `exports.table` (PDF) para los tres módulos | Cada controlador solo declara sus columnas; agregar un módulo nuevo es un método de ~10 líneas. Es la "clase genérica" que pide el examen. |
| Columnas como **closures** (`encabezado => fn ($modelo) => valor`) en lugar de reutilizar los API Resources | Cada módulo decide el formato de cada celda. `UserResource` incluiría `profiles` en esta ruta (una consulta extra por usuario) y el archivo solo necesita las columnas del listado. |
| Rutas `GET /{módulo}/export/{format}` con `whereIn('format', ExportService::FORMATS)` | Un método por módulo para ambos formatos; la ruta hereda el permiso `section:<módulo>` del listado. Un formato no soportado no coincide con la ruta (404) sin llegar al controlador. La lista de formatos vive en un solo lugar. |
| PDF con fuente **DejaVu Sans** | Viene con dompdf y soporta acentos y ñ ("Código", "Fecha de creación"). |
| En Excel el precio se exporta **como número** | Se puede sumar, ordenar y filtrar en la hoja. |
| `login` y `me` devuelven el usuario con **`UserResource`** | Mismo formato que `GET /users/{id}` (`photo_url`, `profiles`, fechas `d/m/Y H:i`); nunca expone `password` ni rutas internas del disco. |
| **Pendiente (si da tiempo):** recuperación con código o enlace de un solo uso | Lo ideal es enviar un código o enlace temporal y que el usuario elija su nueva contraseña (o forzar el cambio de la temporal al iniciar sesión). Se dejó la contraseña temporal porque es lo que pide el PDF ("enviar credenciales al correo"). |
| **Pendiente (al final):** entrega de correos a buzones reales | El sandbox de Mailtrap no entrega al destinatario; quien revise en local ve los correos en su propia bandeja de Mailtrap (con sus credenciales en `.env`). Para entregar a correos reales se necesita un SMTP de envío (Mailtrap Email Sending con dominio verificado u otro proveedor). |
| **Pendiente (si da tiempo):** edición parcial (`PATCH`) también en productos y perfiles | Hoy usan un solo `ProductRequest`/`ProfileRequest` para alta y edición, así que en la edición todos los campos son obligatorios. Se aplicaría el mismo patrón que en usuarios (`sometimes` en un request de edición). |
| **Pendiente (si da tiempo):** filtros, orden y paginación en los listados (`?search=&sort=&direction=&page=&per_page=`) | Con `laravel-mongodb` se traduce a `where` con regex, `orderBy` y `paginate` (como en la bitácora). Los campos de orden deben venir de una lista permitida. Alternativa sin backend: `MatTableDataSource` de Angular Material filtra, ordena y pagina en el cliente. |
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
