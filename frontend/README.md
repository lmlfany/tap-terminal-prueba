# Frontend — Angular 19 + Angular Material

Aplicación web del examen TAP Terminal. Consume la [API del backend](../backend/README.md). Para la descripción general del proyecto, el modelo de datos y las decisiones técnicas, ve el [README principal](../README.md).

- [Requisitos](#requisitos)
- [Instalación](#instalación)
- [Configuración](#configuración)
- [Comandos](#comandos)
- [Estructura](#estructura)
- [Rutas y permisos](#rutas-y-permisos)
- [Sesión y autenticación](#sesión-y-autenticación)
- [Manejo de errores](#manejo-de-errores)
- [Alertas modales](#alertas-modales)
- [Utilidades compartidas](#utilidades-compartidas)
- [Estilos](#estilos)
- [Estado de las pantallas](#estado-de-las-pantallas)

---

## Requisitos

| Herramienta | Versión |
|---|---|
| Node.js | 18.19+, 20.11+ o 22 (probado con 22.23) |
| npm | 10+ |
| Angular CLI | 19 (se usa con `npx ng`, no hace falta instalarlo global) |
| Backend | La API corriendo en `http://127.0.0.1:8000` ([instalación](../backend/README.md#instalación)) |

## Instalación

```powershell
cd frontend
npm install
npx ng serve
```

Abre `http://localhost:4200` y entra con el usuario de prueba del seeder: `admin@tapterminal.test` / `Admin123*`.

> El backend debe estar levantado (`php artisan serve`). Si no responde, la app muestra el modal **"No se pudo conectar con el servidor"**.

## Configuración

La URL de la API está en `src/environments/`:

| Archivo | Se usa en | `apiUrl` |
|---|---|---|
| `environment.development.ts` | `ng serve` (desarrollo) | `http://127.0.0.1:8000/api` |
| `environment.ts` | `ng build` (producción) | `http://127.0.0.1:8000/api` |

`angular.json` reemplaza uno por otro según la configuración (`fileReplacements`). Para apuntar a otro servidor, cambia `apiUrl` en el archivo correspondiente.

**CORS:** el backend permite cualquier origen y expone el header `Content-Disposition` (`config/cors.php`), que el frontend necesita para leer el nombre de los archivos PDF/Excel.

## Comandos

| Comando | Qué hace |
|---|---|
| `npx ng serve` | Servidor de desarrollo en `http://localhost:4200` con recarga automática |
| `npx ng build` | Compila para producción en `dist/frontend` |
| `npx ng build --configuration development` | Compila sin optimizar (útil para revisar errores de plantilla) |
| `npx ng test` | Pruebas unitarias con Karma (por ahora solo los `.spec.ts` que genera el CLI) |

## Estructura

```
src/
  environments/                         -> URL de la API por entorno
  styles.scss                           -> variables de marca y clases globales (card, btn, table, chip)
  app/
    app.config.ts                       -> router, HttpClient con interceptores, animaciones
    app.routes.ts                       -> rutas con carga diferida y guards
    core/                               -> piezas únicas de la app
      guards/
        auth.guard.ts                   -> exige sesión
        section.guard.ts                -> exige la sección de la ruta (data.section)
      interceptors/
        auth.interceptor.ts             -> agrega Authorization: Bearer y Accept: application/json
        error.interceptor.ts            -> 401 → login; 403 y 5xx → modal
      models/
        api.model.ts                    -> ApiResponse<T> (envoltura "data" de los API Resources)
        auth.model.ts                   -> User, LoginResponse, MeResponse
      services/auth.service.ts          -> token, usuario y secciones (signals)
    layout/shell/                       -> barra lateral con menú filtrado por permisos + <router-outlet>
    shared/                             -> piezas reutilizables entre módulos
      components/alert-dialog/          -> modal de aviso/confirmación y sus tipos
      services/alert.service.ts         -> showAlert() / hideAlert()
      utils/
        download.ts                     -> saveBlob(): descarga PDF/Excel con el nombre del backend
        form-errors.ts                  -> applyServerErrors(): errores 422 → controles del formulario
    features/                           -> una carpeta por módulo
      auth/login/                       -> pantalla de login
      home/                             -> panel de inicio
      products/
        products.service.ts             -> llamadas a /products
        product.model.ts                -> Product, ProductPayload
        products-list/                  -> tabla, acciones y descargas
        product-form/                   -> alta y edición (modal)
        product-detail/                 -> detalle (modal)
      profiles/                         -> en progreso (misma estructura que products)
```

Todos los componentes son **standalone** (sin `NgModule`): cada uno declara en `imports` lo que usa su plantilla.

## Rutas y permisos

| Ruta | Componente | Guards | Sección requerida |
|---|---|---|---|
| `/login` | `LoginComponent` | — | — |
| `/` | `ShellComponent` → `HomeComponent` | `authGuard` | — |
| `/productos` | `ProductsListComponent` | `authGuard` (heredado) + `sectionGuard` | `productos` |
| `/usuarios` | *pendiente* | `authGuard` + `sectionGuard` | `usuarios` |
| `/perfiles` | *pendiente* | `authGuard` + `sectionGuard` | `perfiles` |
| `/bitacora` | *pendiente* | `authGuard` + `sectionGuard` | `bitacora` |
| `**` | redirige a `/` | — | — |

- Las pantallas protegidas son **hijas del Shell**, así heredan la barra lateral y el `authGuard`.
- Cada ruta se carga bajo demanda (`loadComponent`): el código de un módulo se descarga solo cuando el usuario entra.
- `sectionGuard` lee la sección de `data: { section: '...' }`. Si el usuario no la tiene, lo manda a `/`.
- El **menú** (`ShellComponent`) solo muestra las secciones que el usuario tiene. Es un `computed()` sobre `AuthService.sections`, así que se actualiza solo.

> El frontend solo **oculta** lo que el usuario no puede usar. Quien realmente protege los datos es el backend: el middleware `section:<clave>` responde 403 aunque alguien llame la API directamente.

### Agregar una pantalla protegida

```ts
// app.routes.ts, dentro de children del Shell
{
  path: 'usuarios',
  canActivate: [sectionGuard],
  data: { section: 'usuarios' },
  loadComponent: () =>
    import('./features/users/users-list/users-list.component').then((m) => m.UsersListComponent),
},
```

## Sesión y autenticación

`AuthService` guarda la sesión en tres partes:

| Dato | Dónde | Para qué |
|---|---|---|
| Token | `localStorage` (`tap_token`) | Sobrevive a recargas; lo agrega el interceptor a cada petición |
| Usuario | signal `user` | Nombre en la cabecera del Shell |
| Secciones | signal `sections` | Menú y `sectionGuard` |

**Flujo:**

1. **Login:** `POST /auth/login` → guarda el token, el usuario y las secciones.
2. **Recarga de página:** las signals se pierden, pero el token sigue en `localStorage`. El guard llama a `loadSession()`, que pide `GET /auth/me` para recuperar el usuario y las secciones. Si el token ya no sirve, limpia la sesión y manda al login.
3. **Logout:** `POST /auth/logout` (revoca el token en el backend), limpia la sesión y manda al login. Limpia la sesión aunque la petición falle.
4. **Token vencido** (8 horas): la API responde 401 y el interceptor de errores manda al login.

## Manejo de errores

`error.interceptor.ts` revisa todas las respuestas con error:

| Estado | Qué pasa |
|---|---|
| **401** | Limpia la sesión y manda al login (excepto en el propio login, que muestra su mensaje en el formulario) |
| **403** | Modal amarillo "Sin permiso" con el mensaje del backend |
| **422** | No hace nada global: cada formulario pone los errores en sus campos con `applyServerErrors()` |
| **5xx** | Modal rojo con el mensaje del backend (por ejemplo, el 503 de recuperar contraseña); si no trae mensaje, "Ocurrió un error en el servidor" |
| **0** | Modal rojo "No se pudo conectar con el servidor" (backend apagado o bloqueado por CORS) |

El error se vuelve a lanzar (`throwError`), así cada componente puede reaccionar además del aviso global (por ejemplo, dejar de mostrar "Cargando…").

## Alertas modales

Todos los avisos y confirmaciones usan **`AlertService`**, un solo modal reutilizable construido sobre `MatDialog`. `MatDialog` aporta el overlay, el cierre con ESC, el foco dentro del modal y `role="alertdialog"`.

```ts
private readonly alert = inject(AlertService);

// Aviso simple (palomita verde y botón "Aceptar")
this.alert.showAlert({ title: 'Producto creado' });

// Confirmación
this.alert.showAlert({
  icon: 'delete',
  theme: 'red',
  title: 'Eliminar producto',
  text: '¿Seguro que quieres eliminar "Sketchbook A5"?',
  textButton: 'Eliminar',
  textButton2: 'Cancelar',
  onConfirm: async () => {
    await firstValueFrom(this.service.delete(id));
    this.alert.showAlert({ title: 'Producto eliminado' });
  },
});
```

| Opción | Tipo | Por defecto | Descripción |
|---|---|---|---|
| `title` | `string` | — | Título (obligatorio) |
| `text` | `string` | — | Texto debajo del título |
| `icon` | `check_circle` · `delete` · `warning` · `error` · `info` · `logout` · `mail` | `check_circle` | Ícono de Material Icons |
| `theme` | `green` · `red` · `yellow` | `green` | Color del ícono y del botón principal |
| `buttonTheme` | igual que `theme` | el de `theme` | Color del botón principal, si debe ser distinto |
| `textButton` | `string` | `Aceptar` | Texto del botón principal |
| `textButton2` | `string` | — | Si se manda, agrega un segundo botón que solo cierra |
| `onConfirm` | `() => unknown \| Promise<unknown>` | — | Se ejecuta con el botón principal. Si es `async`, el botón muestra "Procesando…" y se deshabilita mientras espera |
| `skipClose` | `boolean` | `false` | No cerrar al confirmar (cuando `onConfirm` decide qué sigue) |

- Solo hay **una alerta abierta a la vez**: abrir otra cierra la anterior. Por eso, si el `onConfirm` de una confirmación falla, el modal de error del interceptor la reemplaza.
- `hideAlert()` cierra la alerta abierta.

## Utilidades compartidas

| Función | Archivo | Uso |
|---|---|---|
| `saveBlob(res, nombreRespaldo)` | `shared/utils/download.ts` | Descarga un archivo pedido con `responseType: 'blob'` y `observe: 'response'`. Usa el nombre del header `Content-Disposition` (`productos-20261207-012621.pdf`); si no llega, usa el de respaldo |
| `applyServerErrors(form, err)` | `shared/utils/form-errors.ts` | Pone cada error 422 de Laravel (`errors.campo[0]`) en el control con el mismo nombre, como error `server`. La plantilla lo muestra con `getError('server')` |

## Estilos

- **Angular Material** con el tema precompilado `cyan-orange` para formularios y diálogos.
- **`styles.scss`** define las variables de la marca (`--tap-yellow`, `--surface`, `--muted`, `--radius-card`…) y clases globales: `.card`, `.card-header`, `.btn` (`-primary`, `-soft`, `-neutral`, `-danger`, `-sm`), `.table`, `.chip`, `.detail-list`, `.dialog-form`.
- Los componentes usan estas clases y variables en lugar de repetir colores. El bloque `:root` debe quedarse al inicio de `styles.scss`: sin él, nada toma los colores.
- Fuente **Inter** (Google Fonts) e íconos **Material Icons**, cargados en `index.html`.

## Estado de las pantallas

| Pantalla | Estado |
|---|---|
| Login | ✅ Formulario reactivo con validación de correo y mensaje de error del backend |
| Layout (Shell) | ✅ Barra lateral con menú por permisos, nombre del usuario y cerrar sesión |
| Productos | ✅ Tabla (código, nombre, precio, fecha), Ver / Editar / Eliminar, alta en modal, descarga PDF y Excel |
| Perfiles | 🚧 En progreso (servicio y listado; faltan formulario, detalle en modal y ruta) |
| Usuarios | ⏳ Pendiente |
| Bitácora | ⏳ Pendiente |
| Recuperar contraseña | ⏳ Pendiente (el login ya enlaza a `/recuperar`, pero la ruta aún no existe) |
