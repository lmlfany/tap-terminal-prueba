# Backend — API Laravel 11 + MongoDB

API REST del examen TAP Terminal. Para la descripción general del proyecto y el modelo de datos, ve el [README principal](../README.md).

- [Requisitos](#requisitos)
- [Instalación](#instalación)
- [Variables de entorno](#variables-de-entorno)
- [Migraciones, índices y seeder](#migraciones-índices-y-seeder)
- [Estructura](#estructura)
- [Convenciones de la API](#convenciones-de-la-api)
- [Endpoints](#endpoints)
- [Colección de Postman](#colección-de-postman)
- [Comandos útiles](#comandos-útiles)

---

## Requisitos

- PHP **8.2** con las extensiones `mbstring`, `openssl`, `fileinfo`, `curl` y **`mongodb`**
- Composer 2
- MongoDB Atlas (o MongoDB local)

### Extensión `mongodb` de PHP en Windows

1. Revisa tu versión de PHP y si es *Thread Safe* (TS) o *Non Thread Safe* (NTS):
   ```powershell
   php -i | Select-String "PHP Version|Thread Safety|Architecture"
   ```
2. Descarga el DLL que corresponda (PHP 8.2, TS/NTS, x64) desde los *releases* de [mongodb/mongo-php-driver](https://github.com/mongodb/mongo-php-driver/releases).
3. Copia `php_mongodb.dll` a la carpeta `ext` de tu PHP.
4. Agrega esta línea en `php.ini`:
   ```ini
   extension=mongodb
   ```
5. Verifica:
   ```powershell
   php --ri mongodb
   ```

> En Atlas, agrega tu IP en **Network Access**; si no, la conexión falla con `No suitable servers found`.

### Certificados SSL de PHP en Windows (correo SMTP)

Si al enviar correos aparece `Unable to connect with STARTTLS ... certificate verify failed`, PHP no tiene un paquete de certificados raíz válido (pasa en Windows y con antivirus que inspeccionan TLS, como Norton o Avast).

1. Descarga el paquete de certificados de curl:
   ```powershell
   Invoke-WebRequest https://curl.se/ca/cacert.pem -OutFile C:\php82\extras\ssl\cacert.pem
   ```
2. En `php.ini`, apunta OpenSSL a ese archivo:
   ```ini
   openssl.cafile="C:\php82\extras\ssl\cacert.pem"
   curl.cainfo="C:\php82\extras\ssl\cacert.pem"
   ```
3. Si tu antivirus inspecciona conexiones cifradas, exporta su certificado raíz (`certmgr.msc` → *Entidades de certificación raíz de confianza*) en Base-64 y agrégalo al final de `cacert.pem`.
4. Verifica que PHP lo esté usando:
   ```powershell
   php -r "echo ini_get('openssl.cafile');"
   ```

> No desactives la verificación (`verify_peer=false`) ni quites `MAIL_ENCRYPTION`: el correo lleva contraseñas.

---

## Instalación

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
# Edita .env con tu cadena de conexión (DB_URI)
php artisan migrate --seed
php artisan storage:link   # una sola vez: expone storage/app/public en /storage (fotos de usuarios)
php artisan serve
```

La API queda en `http://127.0.0.1:8000/api`.

---

## Variables de entorno

Archivo `.env` (se parte de `.env.example`; **nunca se sube al repo**).

| Variable | Ejemplo | Descripción |
|---|---|---|
| `APP_URL` | `http://127.0.0.1:8000` | Base de las URLs públicas. **Debe incluir el puerto** de `php artisan serve`; si no, `photo_url` apunta a una dirección incorrecta. |
| `FRONTEND_URL` | `http://localhost:4200` | URL del frontend. La usa el botón **Iniciar sesión** de los correos (`FRONTEND_URL/login`). |
| `APP_DEBUG` | `false` | En `true` los errores incluyen `exception`, rutas y `trace`. Solo para desarrollo local. |
| `APP_LOCALE` | `es` | Idioma de los mensajes de validación y error |
| `SANCTUM_EXPIRATION` | `480` | Minutos de vida de cada token desde que se emite (480 = 8 horas). Al vencer, la API responde 401 y hay que volver a iniciar sesión. `0` desactiva la expiración. |
| `DB_CONNECTION` | `mongodb` | Conexión por defecto |
| `DB_URI` | `mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/` | Cadena de conexión de Atlas |
| `DB_DATABASE` | `tap_prueba` | Nombre de la base de datos |
| `SESSION_DRIVER` | `file` | No hay base SQL para sesiones |
| `CACHE_STORE` | `file` | Caché en archivos (incluye el *rate limit* del login) |
| `QUEUE_CONNECTION` | `sync` | Sin colas por ahora |
| `MAIL_MAILER` | `smtp` | Envío de correos (credenciales de usuarios nuevos y recuperación de contraseña) |
| `MAIL_HOST` | `smtp.gmail.com` | SMTP de envío real (ver [Correo](#correo-envío-real-o-sandbox)) |
| `MAIL_PORT` | `587` | STARTTLS |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | `<cuenta>@gmail.com` / `<contrasena-de-aplicacion>` | Cuenta de Gmail y su **contraseña de aplicación** (no la contraseña normal). Nunca se suben al repo. |
| `MAIL_ENCRYPTION` | `tls` | Cifrado de la conexión SMTP |
| `MAIL_FROM_ADDRESS` | `"<cuenta>@gmail.com"` | Remitente. Debe ser la misma cuenta de `MAIL_USERNAME`: Gmail reescribe el remitente si no coincide |

> No uses `MAIL_MAILER=log`: escribe el correo completo, con la contraseña en texto plano, en `storage/logs/laravel.log`.

### Correo: envío real o sandbox

Los correos (credenciales al crear un usuario y contraseña temporal al recuperarla) usan SMTP. Hay dos opciones; solo cambia el bloque `MAIL_*` del `.env`:

| Opción | ¿A dónde llega? | Configuración |
|---|---|---|
| **Gmail** (envío real, la usada en el proyecto) | Al buzón real del destinatario | 1. Usa una cuenta de Gmail **dedicada** al proyecto. 2. Activa la verificación en 2 pasos. 3. Crea una contraseña de aplicación en `myaccount.google.com/apppasswords` y pégala sin espacios en `MAIL_PASSWORD`. Límite aproximado: 500 correos al día. |
| **Mailtrap Email Sandbox** | A tu bandeja de pruebas de Mailtrap, nunca al destinatario | `MAIL_HOST=sandbox.smtp.mailtrap.io`, `MAIL_PORT=2525` y el usuario y contraseña de **Email Testing → Inbox → Integration → SMTP** (bloque comentado en `.env.example`). |

Después de cambiar el `.env`: `php artisan config:clear` y reinicia `php artisan serve`.

> Las credenciales SMTP viven solo en el `.env` de cada quien: quien clone el repo necesita las suyas (de Gmail o de Mailtrap).

| Error en `storage/logs/laravel.log` | Causa |
|---|---|
| `535 Username and Password not accepted` | Se usó la contraseña normal en lugar de la de aplicación, o se copió con espacios |
| `certificate verify failed` | Certificados de PHP en Windows: ver [Certificados SSL](#certificados-ssl-de-php-en-windows-correo-smtp) |

**Plantilla:** `resources/views/emails/user-credentials.blade.php`, una sola vista para el alta y la recuperación (`$isReset`). Usa los colores de la app (fondo `#F4F4EF`, tarjeta blanca, amarillo `#F5E33D`), tablas y estilos en línea, porque Gmail y Outlook ignoran casi todo el CSS externo. Incluye un botón **Iniciar sesión** hacia `FRONTEND_URL/login` y un aviso de seguridad distinto en cada caso.

---

## Migraciones, índices y seeder

```powershell
php artisan migrate        # crea los índices únicos en MongoDB
php artisan db:seed        # datos iniciales (idempotente)
php artisan migrate:fresh --seed   # borra todo y vuelve a crear
```

**Índices** (`database/migrations/..._create_mongodb_indexes.php` y `..._add_audit_logs_and_profiles_indexes.php`):

| Colección | Índices |
|---|---|
| `users` | únicos: `email`, `code` |
| `profiles` | únicos: `code`, `name` |
| `products` | único: `code` |
| `sections` | único: `key` |
| `audit_logs` | compuesto: `model`, `model_id`, `created_at` (desc); índice: `created_at` (desc) |
| `personal_access_tokens` | único: `token`; índice: `tokenable_id` |

**Seeder** (`DatabaseSeeder`, usa `firstOrCreate` para poder ejecutarse varias veces):

- Secciones: `productos`, `usuarios`, `perfiles`, `bitacora`
- Perfil `Administrador`: en cada ejecución se le reasignan **todas** las secciones, así recibe las nuevas al volver a correr el seeder.
- Usuario admin:

| Correo | Contraseña |
|---|---|
| `admin@tapterminal.test` | `Admin123*` |

- 6 productos de ejemplo (`PRD-0001` a `PRD-0006`). Se identifican por `name` para no duplicarlos.

> Como los modelos usan el trait `Auditable`, el seeder también deja registros `created` en la bitácora, con `user_id: null` porque no hay usuario logueado.

### Tareas programadas

| Tarea | Frecuencia | Qué hace |
|---|---|---|
| `sanctum:prune-expired --hours=24` | Diario, 00:00 | Borra de `personal_access_tokens` los tokens que vencieron hace más de 24 horas. |

```powershell
php artisan schedule:list                        # ver las tareas registradas
php artisan schedule:work                        # ejecutar el scheduler en local (se queda corriendo)
php artisan sanctum:prune-expired --hours=24     # ejecutar la limpieza a mano
```

En producción se activa con una sola entrada de cron: `* * * * * php /ruta/al/proyecto/artisan schedule:run`.

---

## Estructura

```
app/
  Http/
    Controllers/Api/
      AuthController.php                 -> login, me, logout, recuperación de contraseña
      AccountController.php              -> "Mi cuenta": el usuario logueado edita sus datos, foto y contraseña
      ProductController.php              -> CRUD de productos
      ProfileController.php              -> CRUD de perfiles
      SectionController.php              -> catálogo de secciones
      UserController.php                 -> CRUD de usuarios (delega en UserService)
      AuditLogController.php             -> consulta de la bitácora
    Middleware/EnsureSectionAccess.php   -> middleware section:<clave>
    Requests/
      Auth/LoginRequest.php
      Auth/ForgotPasswordRequest.php     -> recuperación de contraseña
      Account/UpdateAccountRequest.php   -> mi cuenta: solo nombre y teléfono (hereda reglas del alta)
      Account/ChangePasswordRequest.php  -> mi cuenta: contraseña actual + nueva confirmada
      Product/ProductRequest.php         -> alta de producto
      Product/UpdateProductRequest.php   -> edición parcial (reglas del alta con sometimes)
      Profile/ProfileRequest.php         -> alta de perfil
      Profile/UpdateProfileRequest.php   -> edición parcial (reglas del alta con sometimes)
      User/StoreUserRequest.php          -> alta (foto requerida)
      User/UpdateUserRequest.php         -> edición parcial (reglas del alta con sometimes, sin foto)
      User/UpdateUserPhotoRequest.php    -> cambio de foto (solo la regla de la foto)
    Resources/                           -> formato de salida (fechas d/m/Y H:i)
      ProductResource.php · ProfileResource.php · UserResource.php · AuditLogResource.php
  Exports/TableExport.php                -> Excel genérico (encabezados + filas)
  Mail/UserCredentialsMail.php           -> correo con usuario y contraseña (alta y recuperación); pasa loginUrl a la vista
  Models/
    Concerns/
      HasAutoCode.php                    -> asigna el código (PRD-0001...) en "creating"
      Auditable.php                      -> registra created/updated/deleted (y password_reset) en audit_logs
    User.php                             -> hereda de MongoDB\Laravel\Auth\User
    Product.php · Profile.php · Section.php
    AuditLog.php                         -> registro de la bitácora
    PersonalAccessToken.php              -> tokens de Sanctum guardados en MongoDB
  Providers/AppServiceProvider.php       -> registra el modelo de tokens en Sanctum
  Services/
    CodeGenerator.php                    -> contador atómico (colección counters)
    UserService.php                      -> foto, contraseña aleatoria, correo y recuperación de contraseña
    ExportService.php                    -> descarga PDF/Excel de cualquier listado (FORMATS = pdf, excel)
bootstrap/app.php                        -> alias de middleware, 401 sin redirección, errores JSON
database/
  migrations/..._create_mongodb_indexes.php
  seeders/DatabaseSeeder.php
resources/views/emails/user-credentials.blade.php  -> plantilla del correo
resources/views/exports/table.blade.php            -> plantilla genérica del PDF
routes/api.php
storage/app/public/users/                -> fotos de perfil (no se suben al repo)
tests/
  Concerns/RefreshMongoDatabase.php      -> borra y vuelve a sembrar la base *_test antes de cada prueba
  Feature/                               -> AuthTest, ProductTest, ProfileTest
```

---

## Convenciones de la API

- **Base URL:** `http://127.0.0.1:8000/api`
- **Headers:** `Accept: application/json` y, en peticiones con body, `Content-Type: application/json`. Las exportaciones devuelven un archivo (`application/pdf` o `.xlsx`); sus errores también llegan en JSON.
- **Archivos:** las peticiones con archivo (alta de usuario y cambio de foto) van en `multipart/form-data` y por `POST`: PHP no procesa `multipart/form-data` en `PUT`/`PATCH`. Por eso la foto tiene su propio endpoint (`POST /users/{id}/photo`) y la edición de datos va en `PATCH` con JSON.
- **Autenticación:** `Authorization: Bearer <token>` (token de Sanctum que devuelve el login).
- **Permisos:** las rutas de cada módulo usan `auth:sanctum` y después `section:<clave>`.
  ```php
  Route::middleware(['auth:sanctum', 'section:productos'])->group(function () {
      // ...
  });
  ```
- **Errores:** todas las rutas `api/*` responden errores en JSON.

| Código | Cuándo | Body |
|---|---|---|
| 401 | Sin token, token inválido, revocado o expirado | `{"message": "No autenticado."}` |
| 403 | El usuario no tiene la sección requerida | `{"message": "No tienes acceso a esta sección."}` |
| 404 | Ruta o recurso inexistente | `{"message": "Recurso no encontrado."}` |
| 409 | Conflicto de negocio (ej. borrar un perfil que tiene usuarios) | `{"message": "..."}` |
| 422 | Falla la validación del FormRequest | `{"message": "...", "errors": {"campo": ["..."]}}` |
| 429 | Se superó el límite de peticiones (incluye la cabecera `Retry-After` en segundos) | `{"message": "Demasiados intentos. Espera un momento e inténtalo de nuevo."}` |
| 500 | Error interno | `{"message": "Error interno del servidor."}` (con `APP_DEBUG=false`; con `true` incluye el detalle para depurar) |

---

## Endpoints

| Método | Ruta | Descripción | Autenticación / permiso |
|---|---|---|---|
| POST | [`/auth/login`](#post-authlogin) | Inicia sesión y devuelve el token | Pública · máx. 5 intentos/min |
| GET | [`/auth/me`](#get-authme) | Usuario autenticado y sus secciones | `auth:sanctum` |
| PUT | [`/auth/me`](#put-authme) | Mi cuenta: actualiza nombre y teléfono | `auth:sanctum` |
| POST | [`/auth/me/photo`](#post-authmephoto) | Mi cuenta: cambia la foto de perfil | `auth:sanctum` |
| PUT | [`/auth/me/password`](#put-authmepassword) | Mi cuenta: cambia la contraseña | `auth:sanctum` · máx. 5 intentos/min |
| POST | [`/auth/logout`](#post-authlogout) | Revoca el token actual | `auth:sanctum` |
| POST | [`/auth/forgot-password`](#post-authforgot-password) | Envía una contraseña temporal al correo registrado | Pública · máx. 3 intentos/min |
| GET | [`/products`](#get-products) | Lista los productos | `section:productos` |
| POST | [`/products`](#post-products) | Crea un producto | `section:productos` |
| GET | [`/products/{id}`](#get-productsid) | Detalle de un producto | `section:productos` |
| PATCH | [`/products/{id}`](#patch-productsid) | Actualiza solo los campos enviados | `section:productos` |
| DELETE | [`/products/{id}`](#delete-productsid) | Elimina un producto | `section:productos` |
| GET | [`/products/export/{format}`](#exportaciones) | Descarga el listado en PDF o Excel | `section:productos` |
| GET | [`/profiles`](#get-profiles) | Lista los perfiles | `section:perfiles` |
| POST | [`/profiles`](#post-profiles) | Crea un perfil | `section:perfiles` |
| GET | [`/profiles/{id}`](#get-profilesid) | Detalle del perfil (modal) | `section:perfiles` |
| PATCH | [`/profiles/{id}`](#patch-profilesid) | Actualiza solo los campos enviados | `section:perfiles` |
| DELETE | [`/profiles/{id}`](#delete-profilesid) | Elimina un perfil sin usuarios | `section:perfiles` |
| GET | [`/profiles/export/{format}`](#exportaciones) | Descarga el listado en PDF o Excel | `section:perfiles` |
| GET | [`/users`](#get-users) | Lista los usuarios | `section:usuarios` |
| POST | [`/users`](#post-users) | Crea un usuario (form-data con foto) | `section:usuarios` |
| GET | [`/users/{id}`](#get-usersid) | Detalle con perfiles relacionados | `section:usuarios` |
| PATCH | [`/users/{id}`](#patch-usersid) | Actualiza solo los campos enviados (JSON) | `section:usuarios` |
| POST | [`/users/{id}/photo`](#post-usersidphoto) | Cambia la foto de perfil (form-data) | `section:usuarios` |
| DELETE | [`/users/{id}`](#delete-usersid) | Elimina un usuario (no a sí mismo) | `section:usuarios` |
| GET | [`/users/export/{format}`](#exportaciones) | Descarga el listado en PDF o Excel | `section:usuarios` |
| GET | [`/sections`](#get-sections) | Catálogo de secciones | `section:perfiles` |
| GET | [`/audit-logs`](#get-audit-logs) | Bitácora de cambios (paginada) | `section:bitacora` |

Todas las rutas con `section:` requieren además el token (`auth:sanctum`): sin token → 401; con token pero sin la sección → 403.

> Las respuestas 401, 403, 404, 422 y 429 de auth, productos y perfiles son las reales de la API; las de **usuarios** aún son representativas (se generaron a partir del código). Las 200 y 201 son representativas (los `id`, el token y las fechas cambian en cada instalación).

### Auth

#### `POST /auth/login`

Inicia sesión con correo y contraseña. Devuelve un token Bearer, el usuario y las claves de las secciones a las que tiene acceso (para armar el menú en el frontend). El token vence a los `SANCTUM_EXPIRATION` minutos (8 horas por defecto).

`user` usa el mismo `UserResource` que `GET /users/{id}`: incluye `photo_url`, `profiles` y fechas en `d/m/Y H:i`, sin `password` ni `profile_ids`.

- **Autenticación:** pública
- **Límite:** 5 intentos por minuto por IP (`throttle:5,1`)
- **Validaciones** (`LoginRequest`):

| Campo | Reglas |
|---|---|
| `email` | requerido, formato de correo |
| `password` | requerido, texto |

**Request**
```json
{
    "email": "admin@tapterminal.test",
    "password": "Admin123*"
}
```

**200 OK** (el token se ocultó)
```json
{
    "token": "6b16978f101e223cef0bf552|<token-de-ejemplo>",
    "user": {
        "id": "6b16970379e5dd6e670f9d59",
        "code": "USR-0001",
        "email": "admin@tapterminal.test",
        "name": "Administrador",
        "phone": null,
        "photo_url": null,
        "profiles": [
            { "id": "6b16970279e5dd6e670f9d56", "code": "PRF-0001", "name": "Administrador" }
        ],
        "created_at": "07/12/2026 11:22"
    },
    "sections": ["productos", "usuarios", "perfiles", "bitacora"]
}
```

**401 Unauthorized**: el correo no existe o la contraseña es incorrecta (mismo mensaje en ambos casos para no revelar qué correos están registrados).
```json
{
    "message": "Credenciales incorrectas."
}
```

**422 Unprocessable Content**: falla la validación. Solo aparecen los campos con error.

Falta `password`:
```json
{
    "message": "El campo contraseña es obligatorio.",
    "errors": {
        "password": ["El campo contraseña es obligatorio."]
    }
}
```

Falta `email`:
```json
{
    "message": "El campo correo electrónico es obligatorio.",
    "errors": {
        "email": ["El campo correo electrónico es obligatorio."]
    }
}
```

Body vacío (cuando hay varios errores, `message` muestra el primero y cuántos más hay):
```json
{
    "message": "El campo correo electrónico es obligatorio. (y 1 error más)",
    "errors": {
        "email": ["El campo correo electrónico es obligatorio."],
        "password": ["El campo contraseña es obligatorio."]
    }
}
```

**429 Too Many Requests**: más de 5 peticiones en un minuto desde la misma IP. Cuentan todas, también las que fallan por validación o credenciales.
```json
{
    "message": "Demasiados intentos. Espera un momento e inténtalo de nuevo."
}
```
---

#### `GET /auth/me`

Devuelve el usuario autenticado y sus secciones. El frontend lo usa para reconstruir la sesión (menú y guards) al recargar la página.

- **Autenticación:** `Authorization: Bearer <token>`
- **Permiso de sección:** ninguno

**200 OK**
```json
{
    "user": {
        "id": "6b16970379e5dd6e670f9d59",
        "code": "USR-0001",
        "email": "admin@tapterminal.test",
        "name": "Administrador",
        "phone": null,
        "photo_url": null,
        "profiles": [
            { "id": "6b16970279e5dd6e670f9d56", "code": "PRF-0001", "name": "Administrador" }
        ],
        "created_at": "07/12/2026 11:22"
    },
    "sections": ["productos", "usuarios", "perfiles", "bitacora"]
}
```

**401 Unauthorized**: sin token, token inválido o revocado.
```json
{
    "message": "No autenticado."
}
```

---

#### `PUT /auth/me`

"Mi cuenta": el usuario autenticado actualiza **su propio** nombre y teléfono. Siempre actúa sobre el usuario del token (no recibe `id`). `email` y `profile_ids` no están en las reglas: si se envían se ignoran, así nadie cambia su usuario de acceso ni se sube permisos.

- **Autenticación:** `Authorization: Bearer <token>`
- **Permiso de sección:** ninguno (solo sesión)
- **Body (JSON, todos opcionales):** `name` (máx. 150), `phone` (E.164, ej. `+525512345678`; `""` o `null` lo borra)

**200 OK**: `{ "data": { ...usuario, igual que GET /users/{id} } }`

**422**: mismas validaciones y mensajes que el alta de usuarios (`UpdateAccountRequest` hereda de `StoreUserRequest`).

---

#### `POST /auth/me/photo`

Cambia **la propia** foto de perfil. `form-data` con un campo `photo` (jpg, jpeg, png o webp, máx. 2 MB). Reutiliza `UpdateUserPhotoRequest` y `UserService::updatePhoto()`: guarda la nueva, actualiza y borra la anterior.

- **Autenticación:** `Authorization: Bearer <token>`
- **Permiso de sección:** ninguno (solo sesión)

**200 OK**: `{ "data": { ...usuario con el nuevo photo_url } }` · **422**: foto faltante o inválida.

---

#### `PUT /auth/me/password`

Cambia **la propia** contraseña. Guarda la nueva con bcrypt (cast `hashed`) y **revoca los demás tokens** del usuario; el token de esta petición sigue activo. En la bitácora queda un `updated` con `password: "[actualizada]"`.

- **Autenticación:** `Authorization: Bearer <token>`
- **Permiso de sección:** ninguno · **Límite:** 5 intentos por minuto
- **Body (JSON):**
  - `current_password`: requerida; debe ser la contraseña actual (`current_password:sanctum`).
  - `password`: requerida, mín. 8 con letras y números, distinta de la actual.
  - `password_confirmation`: igual a `password`.

**200 OK**
```json
{
    "message": "Contraseña actualizada."
}
```

**422 Unprocessable Content**: contraseña actual incorrecta.
```json
{
    "message": "La contraseña actual no es correcta.",
    "errors": {
        "current_password": ["La contraseña actual no es correcta."]
    }
}
```

---

#### `POST /auth/logout`

Revoca **solo el token actual**: lo elimina de `personal_access_tokens`. Los tokens de otras sesiones del mismo usuario siguen activos.

- **Autenticación:** `Authorization: Bearer <token>`
- **Permiso de sección:** ninguno
- **Body:** ninguno

**200 OK**
```json
{
    "message": "Sesión cerrada."
}
```

**401 Unauthorized**: sin token, token inválido o ya revocado.
```json
{
    "message": "No autenticado."
}
```

---

#### `POST /auth/forgot-password`

Recuperación de contraseña. Valida que el correo pertenezca a un usuario, genera una **contraseña temporal**, la envía a ese correo con `UserCredentialsMail` (asunto *"Recuperación de contraseña - TAP Terminal"*) y después la guarda con bcrypt. También **revoca todos los tokens** del usuario.

- **Autenticación:** pública
- **Límite:** 3 peticiones por minuto por IP (`throttle:3,1`)
- **Validaciones** (`ForgotPasswordRequest`): `email` requerido, formato de correo, máx. 150 y **debe existir en `users`** (`Rule::exists`). Se busca en minúsculas. Con `bail`, si el formato es inválido no se consulta la base.

**Request**
```json
{
    "email": "admin@tapterminal.test"
}
```

**200 OK**: el correo está registrado y se envió la contraseña temporal.
```json
{
    "message": "Te enviamos una contraseña temporal a tu correo."
}
```

**422**: el correo no está registrado.
```json
{
    "message": "No existe un usuario registrado con ese correo.",
    "errors": {
        "email": ["No existe un usuario registrado con ese correo."]
    }
}
```

**422**: falta el correo o no tiene formato válido.
```json
{
    "message": "El campo correo electrónico no es un correo válido.",
    "errors": {
        "email": ["El campo correo electrónico no es un correo válido."]
    }
}
```

**429**: más de 3 peticiones en un minuto.
```json
{
    "message": "Demasiados intentos. Espera un momento e inténtalo de nuevo."
}
```

**503**: no se pudo enviar el correo (por ejemplo, el SMTP no responde). La contraseña **no cambia**.
```json
{
    "message": "No se pudo enviar el correo. Tu contraseña no cambió; intenta de nuevo más tarde."
}
```

**Flujo interno** (`UserService::recoverPassword`, devuelve `true` si envió el correo):

1. Busca el usuario por correo (el FormRequest ya validó que existe).
2. Genera la contraseña temporal con `Str::password(12)`.
3. **Envía el correo primero.** Si falla, registra el error con `report()` (queda en `storage/logs/laravel.log`, sin la contraseña), devuelve `false` y no cambia nada: la contraseña anterior sigue funcionando y el controlador responde 503.
4. Guarda la nueva contraseña (cast `hashed` → bcrypt). La bitácora lo registra con la acción **`password_reset`** y el propio usuario como autor (`user_id`/`user_name`), con `"password": "[actualizada]"`.
5. Revoca todos los tokens: las sesiones abiertas se cierran.

---

### Productos

Requieren `Authorization: Bearer <token>` y la sección **`productos`**. Errores comunes a todos: **401** sin token y **403** sin la sección (ver [Convenciones](#convenciones-de-la-api)).

**Validaciones** (`ProductRequest` en el alta; en la edición, `UpdateProductRequest` aplica las mismas reglas solo a los campos enviados):

| Campo | Reglas |
|---|---|
| `name` | requerido, texto, máx. 150 |
| `brand` | requerido, texto, máx. 100 |
| `price` | requerido, numérico, de 0 a 999.99, máx. 2 decimales |

> "Precio máximo 3 dígitos" del PDF se interpreta como **3 dígitos en la parte entera** (hasta 999.99).

#### `GET /products`

Lista todos los productos, del más reciente al más antiguo. `price` es numérico (`189`, `349.5`, `190.99`): el frontend lo muestra con 2 decimales.

**200 OK**
```json
{
    "data": [
        {
            "id": "6b16970579e5dd6e670f9d65",
            "code": "PRD-0006",
            "name": "Puntas de repuesto para lápiz digital",
            "brand": "Huion",
            "price": 129.9,
            "created_at": "07/12/2026 11:22"
        }
    ]
}
```

#### `POST /products`

Crea un producto. `code` y `created_at` se generan solos. Registra un `created` en la bitácora.

**Request**
```json
{
    "name": "Lápiz de grafito 2B",
    "brand": "Faber-Castell",
    "price": 25.50
}
```

**201 Created**
```json
{
    "data": {
        "id": "6b169798101e223cef0bf555",
        "code": "PRD-0007",
        "name": "Lápiz de grafito 2B",
        "brand": "Faber-Castell",
        "price": 25.5,
        "created_at": "07/12/2026 11:25"
    }
}
```

**422**: body vacío.
```json
{
    "message": "El campo nombre es obligatorio. (y 2 errores más)",
    "errors": {
        "name": ["El campo nombre es obligatorio."],
        "brand": ["El campo marca es obligatorio."],
        "price": ["El campo precio es obligatorio."]
    }
}
```

**422**: precio de 1000 o más.
```json
{
    "message": "El precio debe tener máximo 3 dígitos.",
    "errors": {
        "price": ["El precio debe tener máximo 3 dígitos."]
    }
}
```

**422**: más de 2 decimales (`12.345`).
```json
{
    "message": "El campo precio debe tener 0-2 cifras decimales.",
    "errors": {
        "price": ["El campo precio debe tener 0-2 cifras decimales."]
    }
}
```

**422**: precio no numérico (`"abc"`).
```json
{
    "message": "El campo precio debe ser numérico. (y 1 error más)",
    "errors": {
        "price": ["El campo precio debe ser numérico.", "El campo precio debe tener 0-2 cifras decimales."]
    }
}
```

#### `GET /products/{id}`

Detalle de un producto. **200** con `{"data": {...}}`, igual que en el alta.

**404 Not Found**
```json
{
    "message": "Recurso no encontrado."
}
```

#### `PATCH /products/{id}`

Edición parcial: solo se validan y guardan los campos enviados (`sometimes`), con las mismas reglas del alta. Registra un `updated` en la bitácora con el estado anterior y el nuevo de los campos que cambiaron.

- `PUT /products/{id}` apunta al mismo método (lo registra `apiResource`), pero se documenta `PATCH` porque la operación es parcial.
- Un campo enviado vacío (`"name": ""`) da 422; un body vacío (`{}`) responde 200 sin cambios.

**Request**
```json
{
    "price": 59.9
}
```

**200 OK**
```json
{
    "data": {
        "id": "6b169798101e223cef0bf555",
        "code": "PRD-0007",
        "name": "Lápiz de grafito 2B",
        "brand": "Faber-Castell",
        "price": 59.9,
        "created_at": "07/12/2026 11:25"
    }
}
```

**404** si no existe. **422** con los mismos errores del alta.

#### `DELETE /products/{id}`

Elimina el producto. Registra un `deleted` en la bitácora con su último estado.

**200 OK**
```json
{
    "message": "Producto eliminado."
}
```

**404** si no existe.

---

### Perfiles

Requieren token y la sección **`perfiles`**.

**Validaciones** (`ProfileRequest` en el alta; en la edición, `UpdateProfileRequest` aplica las mismas reglas solo a los campos enviados):

| Campo | Reglas |
|---|---|
| `name` | requerido, texto, máx. 100, **único** (al editar se ignora el propio perfil) |
| `sections` | requerido, arreglo con al menos 1 elemento |
| `sections.*` | clave de una sección existente (ver [`GET /sections`](#get-sections)) |

En la respuesta, `sections` trae la clave **y el nombre** de cada sección, listas para mostrarse en el modal de detalle.

#### `GET /profiles`

**200 OK**
```json
{
    "data": [
        {
            "id": "6b169707b33d5be32e074184",
            "code": "PRF-0003",
            "name": "Solo productos",
            "sections": [
                { "key": "productos", "name": "Productos" }
            ],
            "created_at": "07/12/2026 11:22"
        }
    ]
}
```

#### `POST /profiles`

**Request**
```json
{
    "name": "Almacén",
    "sections": ["productos"]
}
```

**201 Created**
```json
{
    "data": {
        "id": "6b1697a7101e223cef0bf559",
        "code": "PRF-0004",
        "name": "Almacén",
        "sections": [
            { "key": "productos", "name": "Productos" }
        ],
        "created_at": "07/12/2026 11:25"
    }
}
```

**422**: body vacío.
```json
{
    "message": "El campo nombre es obligatorio. (y 1 error más)",
    "errors": {
        "name": ["El campo nombre es obligatorio."],
        "sections": ["El campo secciones es obligatorio."]
    }
}
```

**422**: nombre repetido.
```json
{
    "message": "El campo nombre ya ha sido registrado.",
    "errors": {
        "name": ["El campo nombre ya ha sido registrado."]
    }
}
```

**422**: sección inexistente (`"sections": ["ventas"]`).
```json
{
    "message": "El campo sección no está en la lista de valores permitidos.",
    "errors": {
        "sections.0": ["El campo sección no está en la lista de valores permitidos."]
    }
}
```

**422**: arreglo vacío (`"sections": []`). Un arreglo vacío cuenta como campo faltante.
```json
{
    "message": "El campo secciones es obligatorio.",
    "errors": {
        "sections": ["El campo secciones es obligatorio."]
    }
}
```

#### `GET /profiles/{id}`

Detalle para el modal: código, nombre, fecha de creación y secciones relacionadas. **200** con `{"data": {...}}`, igual que en el alta. **404** si no existe.

#### `PATCH /profiles/{id}`

Edición parcial: solo se validan y guardan los campos enviados (`sometimes`), con las mismas reglas del alta. **200** con `{"data": {...}}`. Registra un `updated` en la bitácora.

- `PUT /profiles/{id}` apunta al mismo método (lo registra `apiResource`).
- Si se envía `sections`, debe traer al menos 1 elemento (`[]` → 422).

**403 Forbidden**: el usuario intenta cambiar las secciones de un perfil que él mismo tiene asignado. Sí puede cambiarle el nombre (sin enviar `sections`) o reenviar las mismas secciones en otro orden.
```json
{
    "message": "No puedes cambiar las secciones de un perfil que tienes asignado."
}
```

#### `DELETE /profiles/{id}`

Elimina el perfil **solo si ningún usuario lo tiene asignado**.

**200 OK**
```json
{
    "message": "Perfil eliminado."
}
```

**409 Conflict**: hay usuarios con ese perfil.
```json
{
    "message": "No se puede eliminar: hay usuarios con este perfil."
}
```

---

### Usuarios

Requieren token y la sección **`usuarios`**.

**Validaciones** (`StoreUserRequest` en el alta, `UpdateUserRequest` en la edición, `UpdateUserPhotoRequest` en el cambio de foto):

| Campo | Alta (`POST /users`) | Edición (`PATCH /users/{id}`) |
|---|---|---|
| `name` | requerido, texto, máx. 150 | opcional; si viene, no puede ir vacío |
| `email` | requerido, correo, máx. 150, **único** | opcional; si viene, mismas reglas, ignorando al propio usuario |
| `phone` | opcional, E.164: `^\+[1-9]\d{7,14}$` | opcional; `null` lo borra |
| `photo` | **requerida**, `jpg`/`jpeg`/`png`/`webp`, máx. 2 MB | no se acepta aquí: va en `POST /users/{id}/photo` (requerida, mismas reglas) |
| `profile_ids` | opcional, arreglo | opcional; `[]` quita todos los perfiles |
| `profile_ids.*` | id existente en `profiles`, sin repetir | igual |

En la edición cada regla lleva `sometimes`: si el campo no viene, no se valida ni se modifica.

Antes de validar, el correo se pasa a minúsculas y al teléfono se le quitan espacios y guiones (`+52 55 1234-5678` → `+525512345678`).

**Contraseña:** no se envía. La API genera una aleatoria (`Str::password(12)`), la guarda con bcrypt (cast `hashed`) y la manda por correo con `UserCredentialsMail` (ver [Correo](#correo-envío-real-o-sandbox)). **Nunca viene en la respuesta.**

**Foto:** se guarda en `storage/app/public/users/` con nombre aleatorio. La respuesta trae `photo_url` (`APP_URL/storage/users/...`). Requiere `php artisan storage:link`.

#### `GET /users`

Lista los usuarios con sus perfiles, del más reciente al más antiguo. Los perfiles se precargan con `User::withProfiles()` en **una sola consulta** para todo el listado (no una por usuario).

**200 OK**
```json
{
    "data": [
        {
            "id": "6b1697b4101e223cef0bf55d",
            "code": "USR-0004",
            "email": "ana.lopez@example.com",
            "name": "Ana López",
            "phone": "+5215512345678",
            "photo_url": "http://127.0.0.1:8000/storage/users/FC5P7yp0JfkbToIK9X3oLXv18me5ha63HU66eHYW.png",
            "profiles": [
                { "id": "6b1697a7101e223cef0bf559", "code": "PRF-0004", "name": "Almacén" }
            ],
            "created_at": "07/12/2026 11:25"
        }
    ]
}
```

#### `POST /users`

Crea un usuario. Body en **`multipart/form-data`** (lleva archivo). `code` y `created_at` se generan solos. Registra un `created` en la bitácora (sin la contraseña).

| Campo (form-data) | Ejemplo |
|---|---|
| `name` | `Ana López` |
| `email` | `ana.lopez@example.com` |
| `phone` | `+5215512345678` |
| `photo` | *(archivo)* |
| `profile_ids[]` | `6751f0c2a1b2c3d4e5f60030` (repetir la llave por cada perfil) |

**201 Created**
```json
{
    "data": {
        "id": "6b1697b4101e223cef0bf55d",
        "code": "USR-0004",
        "email": "ana.lopez@example.com",
        "name": "Ana López",
        "phone": "+5215512345678",
        "photo_url": "http://127.0.0.1:8000/storage/users/FC5P7yp0JfkbToIK9X3oLXv18me5ha63HU66eHYW.png",
        "profiles": [
            { "id": "6b1697a7101e223cef0bf559", "code": "PRF-0004", "name": "Almacén" }
        ],
        "created_at": "07/12/2026 11:25"
    }
}
```

**422**: correo repetido.
```json
{
    "message": "Este correo ya está registrado.",
    "errors": {
        "email": ["Este correo ya está registrado."]
    }
}
```

**422**: teléfono sin código de país (`5512345678`).
```json
{
    "message": "El teléfono debe incluir el código de país, por ejemplo +5215512345678.",
    "errors": {
        "phone": ["El teléfono debe incluir el código de país, por ejemplo +5215512345678."]
    }
}
```

**422**: sin foto.
```json
{
    "message": "La foto de perfil es obligatoria.",
    "errors": {
        "photo": ["La foto de perfil es obligatoria."]
    }
}
```

Otros mensajes: foto de otro tipo → `La foto debe ser una imagen JPG, JPEG, PNG o WEBP.`; más de 2 MB → `La foto no debe pesar más de 2 MB.`; perfil inexistente → `El perfil seleccionado no existe.` (en `profile_ids.N`).

#### `GET /users/{id}`

Detalle: usuario (correo), nombre, teléfono, foto y **perfiles relacionados** (`profiles: [{id, code, name}]`). **200** con `{"data": {...}}`, igual que en el alta.

**404 Not Found**
```json
{
    "message": "Recurso no encontrado."
}
```

#### `PATCH /users/{id}`

Actualiza **solo los campos que se envían** (body en JSON). Registra un `updated` en la bitácora con los campos que cambiaron. Un body vacío (`{}`) responde 200 sin cambios.

```json
{
    "phone": "+5215598765432"
}
```

**200** con `{"data": {...}}`; **404** si no existe; **422** con los mismos mensajes del alta para los campos enviados (por ejemplo, `"name": ""` → `El campo nombre es obligatorio.`).

- Para quitar el teléfono: `"phone": null`. Para quitar todos los perfiles: `"profile_ids": []`.
- `PUT /users/{id}` apunta al mismo método (lo registra `apiResource`), pero se documenta `PATCH` porque la operación es parcial.
- Solo JSON: un `PATCH` en `form-data` llega vacío a PHP. La foto se cambia con el endpoint siguiente.

**403 Forbidden**: el usuario intenta cambiar sus propios `profile_ids`. Sí puede editar su nombre, correo o teléfono, y reenviar los mismos perfiles (en cualquier orden) no cuenta como cambio.
```json
{
    "message": "No puedes cambiar tus propios perfiles."
}
```

#### `POST /users/{id}/photo`

Cambia **solo la foto de perfil**. Body en `multipart/form-data` con un único campo `photo` (archivo).

Guarda la nueva imagen, actualiza el usuario y **después** borra la foto anterior del disco. Si falla al guardar en la base de datos, borra la imagen nueva para no dejar archivos huérfanos. Registra un `updated` en la bitácora (`before.photo` / `after.photo`).

**200** con `{"data": {...}}` y el nuevo `photo_url`; **404** si no existe.

**422**: sin archivo.
```json
{
    "message": "La foto de perfil es obligatoria.",
    "errors": {
        "photo": ["La foto de perfil es obligatoria."]
    }
}
```

Otros mensajes: archivo de otro tipo → `La foto debe ser una imagen JPG, JPEG, PNG o WEBP.`; más de 2 MB → `La foto no debe pesar más de 2 MB.`

#### `DELETE /users/{id}`

Elimina el usuario, **revoca todos sus tokens** y borra su foto. Registra un `deleted` en la bitácora.

**200 OK**
```json
{
    "message": "Usuario eliminado."
}
```

**403 Forbidden**: el usuario intenta eliminarse a sí mismo.
```json
{
    "message": "No puedes eliminar tu propio usuario."
}
```

**404** si no existe.

---

### Secciones

#### `GET /sections`

Catálogo de secciones para el formulario de perfiles, ordenado por nombre. Requiere token y la sección **`perfiles`**, porque solo se usa al administrar perfiles.

**200 OK**
```json
{
    "data": [
        { "key": "bitacora", "name": "Bitácora", "id": "6b16970279e5dd6e670f9d55" },
        { "key": "perfiles", "name": "Perfiles", "id": "6b16970279e5dd6e670f9d54" },
        { "key": "productos", "name": "Productos", "id": "6b16970279e5dd6e670f9d52" },
        { "key": "usuarios", "name": "Usuarios", "id": "6b16970279e5dd6e670f9d53" }
    ]
}
```

---

### Bitácora

#### `GET /audit-logs`

Lista los cambios registrados, del más reciente al más antiguo, **paginados de 50 en 50**. Requiere token y la sección **`bitacora`**.

**Query params opcionales:**

| Parámetro | Ejemplo | Descripción |
|---|---|---|
| `model` | `Product` | `Product`, `Profile` o `User` |
| `model_id` | `6751f0c2a1b2c3d4e5f60020` | id del documento |
| `page` | `2` | página |

Ejemplo: `GET /audit-logs?model=Product&model_id=6751f0c2a1b2c3d4e5f60020`

**200 OK**
```json
{
    "data": [
        {
            "id": "6b169a45e19286f5870cb506",
            "model": "Product",
            "model_id": "6b169a44e19286f5870cb504",
            "model_code": "PRD-0007",
            "action": "updated",
            "changed_fields": ["price"],
            "before": {
                "name": "Lápiz de grafito 2B",
                "brand": "Faber-Castell",
                "price": 25.5,
                "code": "PRD-0007"
            },
            "after": {
                "name": "Lápiz de grafito 2B",
                "brand": "Faber-Castell",
                "price": 59.9,
                "code": "PRD-0007"
            },
            "user": "Administrador General",
            "created_at": "07/12/2026 11:36"
        },
        {
            "id": "6b169a44e19286f5870cb505",
            "model": "Product",
            "model_id": "6b169a44e19286f5870cb504",
            "model_code": "PRD-0007",
            "action": "created",
            "changed_fields": [],
            "before": null,
            "after": {
                "name": "Lápiz de grafito 2B",
                "brand": "Faber-Castell",
                "price": 25.5,
                "code": "PRD-0007"
            },
            "user": "Administrador General",
            "created_at": "07/12/2026 11:36"
        }
    ],
    "links": {
        "first": "http://127.0.0.1:8000/api/audit-logs?page=1",
        "last": "http://127.0.0.1:8000/api/audit-logs?page=1",
        "prev": null,
        "next": null
    },
    "meta": {
        "current_page": 1,
        "from": 1,
        "last_page": 1,
        "links": [
            { "url": null, "label": "&laquo; Anterior", "active": false },
            { "url": "http://127.0.0.1:8000/api/audit-logs?page=1", "label": "1", "active": true },
            { "url": null, "label": "Siguiente &raquo;", "active": false }
        ],
        "path": "http://127.0.0.1:8000/api/audit-logs",
        "per_page": 50,
        "to": 2,
        "total": 2
    }
}
```

| `action` | `before` | `after` |
|---|---|---|
| `created` | `null` | documento creado |
| `updated` | estado anterior | estado nuevo (solo si cambió algo además de `updated_at`) |
| `password_reset` | estado anterior | estado nuevo con `"password": "[actualizada]"`; el autor es el propio usuario |
| `deleted` | último estado | `null` |

La contraseña y el `remember_token` nunca se guardan. Si la contraseña cambia, `after.password` vale `"[actualizada]"`.

### Exportaciones

#### `GET /{módulo}/export/{format}`

Descarga el listado completo de un módulo como archivo. `{format}` acepta `pdf` o `excel` (`ExportService::FORMATS`); cualquier otro valor responde **404** porque la ruta no coincide (`whereIn`).

| Ruta | Permiso | Columnas |
|---|---|---|
| `/products/export/{format}` | `section:productos` | Código, Nombre, Marca, Precio, Fecha de creación |
| `/users/export/{format}` | `section:usuarios` | Código, Usuario, Nombre, Fecha de creación |
| `/profiles/export/{format}` | `section:perfiles` | Código, Nombre, Fecha de creación |

- **Orden:** del más reciente al más antiguo, igual que el listado.
- **Fechas:** `DD/MM/YYYY HH:MM`.
- **Precio:** siempre con 2 decimales (`189.00`). En Excel la celda sigue siendo un número con formato `0.00` (se puede sumar y filtrar); en el PDF se formatea con `number_format`. Aplica a cualquier columna con decimales (`float`), no solo al precio.
- **Nombre del archivo:** `<módulo>-AAAAMMDD-HHMMSS.pdf|xlsx` (por ejemplo `productos-20261207-012621.pdf`).

**200 OK**: el archivo, con estos headers:

| Formato | `Content-Type` | `Content-Disposition` |
|---|---|---|
| `pdf` | `application/pdf` | `attachment; filename=productos-20261207-012621.pdf` |
| `excel` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | `attachment; filename=productos-20261207-012621.xlsx` |

**Errores** (en JSON): **401** sin token, **403** sin la sección del módulo, **404** formato no soportado.
```json
{
    "message": "Recurso no encontrado."
}
```

**Cómo funciona:** cada controlador define sus columnas como `encabezado => fn ($modelo) => valor` y llama a `ExportService::download()`. El servicio arma las filas una sola vez y genera:

- **PDF:** `barryvdh/laravel-dompdf` con la vista `resources/views/exports/table.blade.php` (fuente DejaVu Sans para acentos y ñ).
- **Excel:** `maatwebsite/excel` con `App\Exports\TableExport` (`FromArray`, `WithHeadings`, `ShouldAutoSize`, `WithStyles`).

```php
public function export(string $format, ExportService $exports): Response
{
    return $exports->download($format, 'Productos', [
        'Código' => fn (Product $p) => $p->code,
        'Precio' => fn (Product $p) => $p->price,
        // ...
    ], Product::orderByDesc('created_at')->get());
}
```

> En Postman usa **Send and Download** (flecha junto a **Send**) para guardar el archivo.

---

## Colección de Postman

Archivos en [`../docs/postman/`](../docs/postman/):

- `TAP-Terminal-Examen.postman_collection.json`: colección v2.1
- `TAP-Terminal-Local.postman_environment.json`: environment local

1. En Postman: **Import** → arrastra los dos archivos.
2. Selecciona el environment **TAP Terminal - Local**.
3. Ejecuta **Auth → Login**: el script de *Tests* guarda el token en `{{token}}`.
4. Los demás requests heredan `Authorization: Bearer {{token}}` de la colección.

| Variable | Valor por defecto |
|---|---|
| `base_url` | `http://127.0.0.1:8000/api` |
| `token` | *(se llena al hacer login)* |
| `product_id` | *(se llena al crear un producto)* |
| `profile_id` | *(se llena al crear un perfil)* |
| `user_id` | *(se llena al crear un usuario)* |

> **Auth → Recuperar contraseña** es pública (sin token). El correo llega al buzón real del usuario con Gmail SMTP, o a tu bandeja de Mailtrap si usas el sandbox.

> **Exportaciones:** usa **Send and Download** para guardar el PDF o el Excel. El request **Exportar productos (formato inválido)** muestra el 404.

> **Crear usuario**, **Cambiar foto de usuario** y **Mi cuenta: cambiar foto** usan `form-data`: en el campo `photo` selecciona una imagen de tu equipo (Postman no guarda el archivo en la colección). No agregues `Content-Type` a mano.

---

## Pruebas y CI

| Suite | Qué prueba | Base de datos |
|---|---|---|
| **Unit** (`tests/Unit`) | Comparación de secciones y perfiles sin importar el orden (`Profile::hasSameSections`, `User::hasProfile`, `User::hasSameProfiles`); reglas del PDF tomadas de los FormRequest reales: precio de máximo 3 dígitos y 2 decimales, y teléfono con código de país (con la misma normalización de espacios y guiones que la API) | No |
| **Feature** (`tests/Feature`) | Login y logout, rutas protegidas (401), alta de producto con código y fecha, precio de más de 3 dígitos (422), acceso sin la sección (403), bitácora con el antes y el después, y reglas de perfiles (no eliminar con usuarios, secciones inexistentes) | Sí (`tap_test`) |

```powershell
php artisan test                      # todas
php artisan test --testsuite=Unit     # solo unitarias (segundos, sin conexión a Atlas)
php artisan test --testsuite=Feature
```

- `phpunit.xml` fuerza la base **`tap_test`** (y `MAIL_MAILER=array`, así no se envían correos). La conexión es la de `DB_URI` en `.env`: en local las pruebas corren contra tu cluster, en una base aparte.
- Antes de cada prueba, `RefreshMongoDatabase` borra esa base, crea los índices y corre el seeder. Como protección, se niega a correr si el nombre de la base no termina en `_test`.

**GitHub Actions** (`.github/workflows/ci.yml`), en cada push a `main`/`master` y en cada pull request:

| Job | Pasos |
|---|---|
| Backend | MongoDB 7 como servicio, PHP 8.2 con la extensión `mongodb`, `composer install`, Pint (`--test`) y `php artisan test` |
| Frontend | Node 22, `npm ci` y `ng build` |

---

## Comandos útiles

```powershell
php artisan serve                 # levantar la API
php artisan route:list --path=api # ver las rutas de la API
php artisan storage:link          # enlace public/storage -> storage/app/public (fotos)
./vendor/bin/pint                 # formato PSR-12
php artisan test                  # pruebas Feature (base tap_test)
php artisan tinker                # consola interactiva
```
