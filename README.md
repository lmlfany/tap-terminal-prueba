# TAP Terminal — Examen de admisión (Área de Desarrollo)

Sistema de administración de **productos, usuarios y perfiles** con control de acceso por secciones, bitácora de cambios y exportación a PDF/Excel.

> Estado actual: backend con **autenticación, permisos por sección, productos, perfiles y bitácora**. Faltan usuarios, exportaciones, recuperación de contraseña y el frontend (ver [Checklist](#checklist-del-pdf)).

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
- [ ] Recuperación de contraseña (correo con contraseña temporal)

### Productos
- [x] Listado (Código, Nombre, Precio, Fecha `DD/MM/YYYY HH:MM`) *(backend)*
- [x] Acciones: Editar, Eliminar, Ver *(backend)*
- [ ] Descarga PDF y Excel
- [x] Alta con código autogenerado y validaciones *(backend)*
- [ ] Pantallas *(frontend)*

### Usuarios
- [ ] Listado (Código, Usuario, Nombre, Fecha)
- [ ] Acciones: Editar, Eliminar, Detalle
- [ ] Descarga PDF y Excel
- [ ] Alta: foto, correo único, teléfono con código de país

### Perfiles
- [x] Listado (Código, Nombre, Fecha) *(backend)*
- [x] Acciones: Editar, Eliminar, Detalle con secciones relacionadas *(backend)*
- [ ] Descarga PDF y Excel
- [ ] Pantallas con detalle en modal *(frontend)*

### Consideraciones adicionales
- [x] Accesos por sección: middleware en backend
- [ ] Accesos por sección: guards y menú en frontend
- [x] Contraseñas hasheadas (cast `hashed` → bcrypt)
- [x] Validación con FormRequest *(login, productos, perfiles)*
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
| **Índices únicos** en `users.email`, en los `code` y en `sections.key` | La unicidad la garantiza la base, no solo la validación. |
| Sesión y caché con el driver **`file`** | No hay base SQL; la API es *stateless* con tokens Bearer. |
| **`throttle:5,1`** en el login | Mitiga ataques de fuerza bruta. |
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
