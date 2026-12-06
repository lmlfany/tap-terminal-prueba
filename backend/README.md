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

- Secciones: `productos`, `usuarios`, `perfiles`, `bitacora`
- Perfil `Administrador`: en cada ejecución se le reasignan **todas** las secciones, así recibe las nuevas al volver a correr el seeder.
- Usuario admin:

| Correo | Contraseña |
|---|---|
| `admin@tapterminal.test` | `Admin123*` |

- 6 productos de ejemplo (`PRD-0001` a `PRD-0006`). Se identifican por `name` para no duplicarlos.

> Como los modelos usan el trait `Auditable`, el seeder también deja registros `created` en la bitácora, con `user_id: null` porque no hay usuario logueado.

---

## Estructura

```
app/
  Http/
    Controllers/Api/
      AuthController.php                 -> login, me, logout
      ProductController.php              -> CRUD de productos
      ProfileController.php              -> CRUD de perfiles
      SectionController.php              -> catálogo de secciones
      AuditLogController.php             -> consulta de la bitácora
    Middleware/EnsureSectionAccess.php   -> middleware section:<clave>
    Requests/
      Auth/LoginRequest.php
      Product/ProductRequest.php
      Profile/ProfileRequest.php
    Resources/                           -> formato de salida (fechas d/m/Y H:i)
      ProductResource.php · ProfileResource.php · AuditLogResource.php
  Models/
    Concerns/
      HasAutoCode.php                    -> asigna el código (PRD-0001...) en "creating"
      Auditable.php                      -> registra created/updated/deleted en audit_logs
    User.php                             -> hereda de MongoDB\Laravel\Auth\User
    Product.php · Profile.php · Section.php
    AuditLog.php                         -> registro de la bitácora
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
| 404 | Ruta o recurso inexistente | `{"message": "No query results for model [App\\Models\\Product] <id>"}` |
| 409 | Conflicto de negocio (ej. borrar un perfil que tiene usuarios) | `{"message": "..."}` |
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
| GET | [`/products`](#get-products) | Lista los productos | `section:productos` |
| POST | [`/products`](#post-products) | Crea un producto | `section:productos` |
| GET | [`/products/{id}`](#get-productsid) | Detalle de un producto | `section:productos` |
| PUT | [`/products/{id}`](#put-productsid) | Actualiza un producto | `section:productos` |
| DELETE | [`/products/{id}`](#delete-productsid) | Elimina un producto | `section:productos` |
| GET | [`/profiles`](#get-profiles) | Lista los perfiles | `section:perfiles` |
| POST | [`/profiles`](#post-profiles) | Crea un perfil | `section:perfiles` |
| GET | [`/profiles/{id}`](#get-profilesid) | Detalle del perfil (modal) | `section:perfiles` |
| PUT | [`/profiles/{id}`](#put-profilesid) | Actualiza un perfil | `section:perfiles` |
| DELETE | [`/profiles/{id}`](#delete-profilesid) | Elimina un perfil sin usuarios | `section:perfiles` |
| GET | [`/sections`](#get-sections) | Catálogo de secciones | `section:perfiles` |
| GET | [`/audit-logs`](#get-audit-logs) | Bitácora de cambios (paginada) | `section:bitacora` |

Todas las rutas con `section:` requieren además el token (`auth:sanctum`): sin token → 401; con token pero sin la sección → 403.

> Las respuestas 401, 403, 404, 422 y 429 son las reales de la API. Las 200 y 201 son representativas (los `id`, el token y las fechas cambian en cada instalación).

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

**200 OK** (respuesta real; el token se ocultó)
```json
{
    "token": "6b14c723c712c2f35d0d44d2|<token-de-ejemplo>",
    "user": {
        "email": "admin@tapterminal.test",
        "name": "Administrador",
        "profile_ids": ["6b14c0bd11d3716f00051376"],
        "code": "USR-0001",
        "updated_at": "2026-12-06T01:56:14.102000Z",
        "created_at": "2026-12-06T01:56:14.102000Z",
        "id": "6b14c0be11d3716f00051377"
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
        "email": "admin@tapterminal.test",
        "name": "Administrador",
        "profile_ids": ["6b14c0bd11d3716f00051376"],
        "code": "USR-0001",
        "updated_at": "2026-12-06T01:56:14.102000Z",
        "created_at": "2026-12-06T01:56:14.102000Z",
        "id": "6b14c0be11d3716f00051377"
    },
    "sections": ["productos", "usuarios", "perfiles", "bitacora"]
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

---

### Productos

Requieren `Authorization: Bearer <token>` y la sección **`productos`**. Errores comunes a todos: **401** sin token y **403** sin la sección (ver [Convenciones](#convenciones-de-la-api)).

**Validaciones** (`ProductRequest`, en alta y edición):

| Campo | Reglas |
|---|---|
| `name` | requerido, texto, máx. 150 |
| `brand` | requerido, texto, máx. 100 |
| `price` | requerido, numérico, de 0 a 999.99, máx. 2 decimales |

> "Precio máximo 3 dígitos" del PDF se interpreta como **3 dígitos en la parte entera** (hasta 999.99).

#### `GET /products`

Lista todos los productos, del más reciente al más antiguo.

**200 OK**
```json
{
    "data": [
        {
            "id": "6751f0c2a1b2c3d4e5f60010",
            "code": "PRD-0001",
            "name": "Sketchbook A5 papel marfil",
            "brand": "Canson",
            "price": 189,
            "created_at": "05/12/2026 18:30"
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
        "id": "6751f0c2a1b2c3d4e5f60020",
        "code": "PRD-0007",
        "name": "Lápiz de grafito 2B",
        "brand": "Faber-Castell",
        "price": 25.5,
        "created_at": "05/12/2026 19:05"
    }
}
```

**422**: body vacío.
```json
{
    "message": "The name field is required. (and 2 more errors)",
    "errors": {
        "name": ["The name field is required."],
        "brand": ["The brand field is required."],
        "price": ["The price field is required."]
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
    "message": "The price field must have 0-2 decimal places.",
    "errors": {
        "price": ["The price field must have 0-2 decimal places."]
    }
}
```

**422**: precio no numérico (`"abc"`).
```json
{
    "message": "The price field must be a number. (and 1 more error)",
    "errors": {
        "price": [
            "The price field must be a number.",
            "The price field must have 0-2 decimal places."
        ]
    }
}
```

#### `GET /products/{id}`

Detalle de un producto. **200** con `{"data": {...}}`, igual que en el alta.

**404 Not Found**
```json
{
    "message": "No query results for model [App\\Models\\Product] 6751f0c2a1b2c3d4e5f60099"
}
```

#### `PUT /products/{id}`

Actualiza nombre, marca y precio. Se envían **los tres campos**, con las mismas validaciones del alta. Registra un `updated` en la bitácora con el estado anterior y el nuevo.

**Request**
```json
{
    "name": "Lápiz de grafito 2B",
    "brand": "Faber-Castell",
    "price": 29.90
}
```

**200 OK**: `{"data": {...}}` con el producto actualizado. **404** si no existe. **422** con los mismos errores del alta.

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

**Validaciones** (`ProfileRequest`):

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
            "id": "6751f0c2a1b2c3d4e5f60001",
            "code": "PRF-0001",
            "name": "Administrador",
            "sections": [
                { "key": "productos", "name": "Productos" },
                { "key": "usuarios", "name": "Usuarios" },
                { "key": "perfiles", "name": "Perfiles" },
                { "key": "bitacora", "name": "Bitácora" }
            ],
            "created_at": "05/12/2026 18:30"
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
        "id": "6751f0c2a1b2c3d4e5f60030",
        "code": "PRF-0002",
        "name": "Almacén",
        "sections": [
            { "key": "productos", "name": "Productos" }
        ],
        "created_at": "05/12/2026 19:10"
    }
}
```

**422**: body vacío.
```json
{
    "message": "The name field is required. (and 1 more error)",
    "errors": {
        "name": ["The name field is required."],
        "sections": ["The sections field is required."]
    }
}
```

**422**: nombre repetido.
```json
{
    "message": "The name has already been taken.",
    "errors": {
        "name": ["The name has already been taken."]
    }
}
```

**422**: sección inexistente (`"sections": ["ventas"]`).
```json
{
    "message": "The selected sections.0 is invalid.",
    "errors": {
        "sections.0": ["The selected sections.0 is invalid."]
    }
}
```

**422**: arreglo vacío (`"sections": []`). Un arreglo vacío cuenta como campo faltante.
```json
{
    "message": "The sections field is required.",
    "errors": {
        "sections": ["The sections field is required."]
    }
}
```

#### `GET /profiles/{id}`

Detalle para el modal: código, nombre, fecha de creación y secciones relacionadas. **200** con `{"data": {...}}`, igual que en el alta. **404** si no existe.

#### `PUT /profiles/{id}`

Actualiza nombre y secciones, con las mismas validaciones del alta. **200** con `{"data": {...}}`. Registra un `updated` en la bitácora.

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

### Secciones

#### `GET /sections`

Catálogo de secciones para el formulario de perfiles, ordenado por nombre. Requiere token y la sección **`perfiles`**, porque solo se usa al administrar perfiles.

**200 OK**
```json
{
    "data": [
        { "key": "bitacora", "name": "Bitácora", "id": "6751f0c2a1b2c3d4e5f60043" },
        { "key": "perfiles", "name": "Perfiles", "id": "6751f0c2a1b2c3d4e5f60042" },
        { "key": "productos", "name": "Productos", "id": "6751f0c2a1b2c3d4e5f60040" },
        { "key": "usuarios", "name": "Usuarios", "id": "6751f0c2a1b2c3d4e5f60041" }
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
            "id": "6751f0c2a1b2c3d4e5f60050",
            "model": "Product",
            "model_id": "6751f0c2a1b2c3d4e5f60020",
            "model_code": "PRD-0007",
            "action": "updated",
            "changed_fields": ["price"],
            "before": { "code": "PRD-0007", "name": "Lápiz de grafito 2B", "brand": "Faber-Castell", "price": 25.5 },
            "after": { "code": "PRD-0007", "name": "Lápiz de grafito 2B", "brand": "Faber-Castell", "price": 29.9 },
            "user": "Administrador",
            "created_at": "05/12/2026 19:20"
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
        "path": "http://127.0.0.1:8000/api/audit-logs",
        "per_page": 50,
        "to": 1,
        "total": 1
    }
}
```

| `action` | `before` | `after` |
|---|---|---|
| `created` | `null` | documento creado |
| `updated` | estado anterior | estado nuevo (solo si cambió algo además de `updated_at`) |
| `deleted` | último estado | `null` |

La contraseña y el `remember_token` nunca se guardan. Si la contraseña cambia, `after.password` vale `"[actualizada]"`.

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

---

## Comandos útiles

```powershell
php artisan serve                 # levantar la API
php artisan route:list --path=api # ver las rutas de la API
./vendor/bin/pint                 # formato PSR-12
php artisan tinker                # consola interactiva
```
