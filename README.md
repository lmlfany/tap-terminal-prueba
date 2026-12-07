# TAP Terminal — Examen de admisión (Área de Desarrollo)

Sistema de administración de **productos, usuarios y perfiles** con control de acceso por secciones, bitácora de cambios y exportación a PDF/Excel.

> Estado actual: backend y frontend completos: **autenticación, recuperación de contraseña, "Mi cuenta", permisos por sección, productos, perfiles, usuarios, bitácora y exportaciones PDF/Excel** (ver [checklist](docs/checklist.md)), con pruebas Feature y CI en GitHub Actions. Pendiente opcional: Swagger.

## Documentación

| Parte | Contenido |
|---|---|
| **[Backend](backend/README.md)** | Instalación, variables de entorno, seeder, convenciones de la API y **detalle de cada endpoint con todas sus respuestas** |
| **[Frontend](frontend/README.md)** | Instalación, estructura, rutas y permisos, sesión, manejo de errores, modales, componentes compartidos y estado de las pantallas |
| [Checklist](docs/checklist.md) | Requisitos del PDF y su estado (backend, frontend y extras) |
| [Postman](docs/postman/) | Colección v2.1 y environment local ([cómo importarla](backend/README.md#colección-de-postman)) |
| [Documentación de la API (en línea)](https://dev-436536.docs.buildwithfern.com/tap-terminal-examen/auth) | Documentación publicada a partir de la colección de Postman |
| [Diseño en Figma](https://www.figma.com/design/hdJa72C7pdixJM8S4WJen9/PruebaTap?node-id=0-1&t=U4MgL8i8eXiDAMoe-1) | Diseño de pantallas y modales del frontend |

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
/backend            -> API Laravel 11 (ver backend/README.md)
/frontend           -> App Angular 19 (ver frontend/README.md)
/.github            -> workflow de CI (GitHub Actions)
/docs/postman       -> colección y environment de Postman
/docs/checklist.md  -> requisitos del PDF y su estado
/docs/diseño        -> referencias visuales de pantallas y modales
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
