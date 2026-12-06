# Backend — API Laravel 11 + MongoDB

API REST del examen TAP Terminal. Para la descripción general del proyecto, el modelo de datos y las decisiones técnicas, ve el [README principal](../README.md).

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

---

## Instalación

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
# Edita .env con tu cadena de conexión (DB_URI)
php artisan migrate --seed
php artisan serve
```

La API queda en `http://127.0.0.1:8000/api`.

---

## Variables de entorno

Archivo `.env` (se parte de `.env.example`; **nunca se sube al repo**).

| Variable | Ejemplo | Descripción |
|---|---|---|
| `APP_DEBUG` | `false` | En `true` los errores incluyen `exception`, rutas y `trace`. Solo para desarrollo local. |
| `DB_CONNECTION` | `mongodb` | Conexión por defecto |
| `DB_URI` | `mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/` | Cadena de conexión de Atlas |
| `DB_DATABASE` | `tap_prueba` | Nombre de la base de datos |
| `SESSION_DRIVER` | `file` | No hay base SQL para sesiones |
| `CACHE_STORE` | `file` | Caché en archivos (incluye el *rate limit* del login) |
| `QUEUE_CONNECTION` | `sync` | Sin colas por ahora |

---

## Migraciones, índices y seeder

```powershell
php artisan migrate        # crea los índices únicos en MongoDB
php artisan db:seed        # datos iniciales (idempotente)
php artisan migrate:fresh --seed   # borra todo y vuelve a crear
```

**Índices** (`database/migrations/..._create_mongodb_indexes.php`):

| Colección | Índices |
|---|---|
| `users` | únicos: `email`, `code` |
| `profiles` | único: `code` |
| `products` | único: `code` |
| `sections` | único: `key` |
| `personal_access_tokens` | único: `token`; índice: `tokenable_id` |

**Seeder** (`DatabaseSeeder`, usa `firstOrCreate` para poder ejecutarse varias veces):

- Secciones: `productos`, `usuarios`, `perfiles`
- Perfil `Administrador` con todas las secciones
- Usuario admin:

| Correo | Contraseña |
|---|---|
| `admin@tapterminal.test` | `Admin123*` |

> Pendiente: productos de ejemplo cuando exista el módulo de Productos.

---

## Estructura

```
app/
  Http/
    Controllers/Api/AuthController.php   -> login, me, logout
    Middleware/EnsureSectionAccess.php   -> middleware section:<clave>
    Requests/Auth/LoginRequest.php       -> validación del login
  Models/
    Concerns/HasAutoCode.php             -> asigna el código (USR-0001...) en "creating"
    User.php                             -> hereda de MongoDB\Laravel\Auth\User
    Profile.php · Section.php
    PersonalAccessToken.php              -> tokens de Sanctum guardados en MongoDB
  Providers/AppServiceProvider.php       -> registra el modelo de tokens en Sanctum
  Services/CodeGenerator.php             -> contador atómico (colección counters)
bootstrap/app.php                        -> alias de middleware, 401 sin redirección, errores JSON
database/
  migrations/..._create_mongodb_indexes.php
  seeders/DatabaseSeeder.php
routes/api.php
```

---

## Convenciones de la API

- **Base URL:** `http://127.0.0.1:8000/api`
- **Headers:** `Accept: application/json` y, en peticiones con body, `Content-Type: application/json`.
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
| 401 | Sin token, token inválido o revocado | `{"message": "Unauthenticated."}` |
| 403 | El usuario no tiene la sección requerida | `{"message": "No tienes acceso a esta sección."}` |
| 404 | Ruta o recurso inexistente | `{"message": "..."}` |
| 422 | Falla la validación del FormRequest | `{"message": "...", "errors": {"campo": ["..."]}}` |
| 429 | Se superó el límite de peticiones | `{"message": "Too Many Attempts."}` |
| 500 | Error interno | `{"message": "Server Error"}` (con `APP_DEBUG=false`) |

---

## Endpoints

| Método | Ruta | Descripción | Autenticación / permiso |
|---|---|---|---|
| POST | [`/auth/login`](#post-authlogin) | Inicia sesión y devuelve el token | Pública · máx. 5 intentos/min |
| GET | [`/auth/me`](#get-authme) | Usuario autenticado y sus secciones | `auth:sanctum` |
| POST | [`/auth/logout`](#post-authlogout) | Revoca el token actual | `auth:sanctum` |

### Auth

#### `POST /auth/login`

Inicia sesión con correo y contraseña. Devuelve un token Bearer, el usuario y las claves de las secciones a las que tiene acceso (para armar el menú en el frontend).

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

**200 OK**
```json
{
    "token": "6751f0c2a1b2c3d4e5f60003|Xy9kP2mQ7vT4rLw8nB3cF6hJ1sD5gA0eZuYiOoKq",
    "user": {
        "code": "USR-0001",
        "name": "Administrador",
        "email": "admin@tapterminal.test",
        "profile_ids": ["6751f0c2a1b2c3d4e5f60001"],
        "updated_at": "2026-12-05T18:30:00.000000Z",
        "created_at": "2026-12-05T18:30:00.000000Z",
        "id": "6751f0c2a1b2c3d4e5f60002"
    },
    "sections": ["productos", "usuarios", "perfiles"]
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
    "message": "The password field is required.",
    "errors": {
        "password": ["The password field is required."]
    }
}
```

Falta `email`:
```json
{
    "message": "The email field is required.",
    "errors": {
        "email": ["The email field is required."]
    }
}
```

Body vacío (cuando hay varios errores, `message` muestra el primero y cuántos más hay):
```json
{
    "message": "The email field is required. (and 1 more error)",
    "errors": {
        "email": ["The email field is required."],
        "password": ["The password field is required."]
    }
}
```

**429 Too Many Requests**: más de 5 peticiones en un minuto desde la misma IP. Cuentan todas, también las que fallan por validación o credenciales.
```json
{
    "message": "Too Many Attempts."
}
```
> Con `APP_DEBUG=true` (desarrollo), esta y otras respuestas de error incluyen además `exception`, `file`, `line` y `trace`.

---

#### `GET /auth/me`

Devuelve el usuario autenticado y sus secciones. El frontend lo usa para reconstruir la sesión (menú y guards) al recargar la página.

- **Autenticación:** `Authorization: Bearer <token>`
- **Permiso de sección:** ninguno

**200 OK**
```json
{
    "user": {
        "code": "USR-0001",
        "name": "Administrador",
        "email": "admin@tapterminal.test",
        "profile_ids": ["6751f0c2a1b2c3d4e5f60001"],
        "updated_at": "2026-12-05T18:30:00.000000Z",
        "created_at": "2026-12-05T18:30:00.000000Z",
        "id": "6751f0c2a1b2c3d4e5f60002"
    },
    "sections": ["productos", "usuarios", "perfiles"]
}
```

**401 Unauthorized**: sin token, token inválido o revocado.
```json
{
    "message": "Unauthenticated."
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
    "message": "Unauthenticated."
}
```

> Las respuestas 401, 422 y 429 son las reales de la API (probadas en Postman). Las 200 son representativas (los `id` y el token cambian en cada instalación).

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

---

## Comandos útiles

```powershell
php artisan serve                 # levantar la API
php artisan route:list --path=api # ver las rutas de la API
./vendor/bin/pint                 # formato PSR-12
php artisan tinker                # consola interactiva
```
