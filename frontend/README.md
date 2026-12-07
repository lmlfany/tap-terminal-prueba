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
- [Modales](#modales)
- [Alertas modales](#alertas-modales)
- [Componentes compartidos](#componentes-compartidos)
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
  styles.scss                           -> tema claro de Material, variables de marca y clases globales
  app/
    app.config.ts                       -> router, HttpClient con interceptores, opciones comunes de MatDialog
    app.routes.ts                       -> rutas con carga diferida, guards y títulos de cada página
    core/                               -> piezas únicas de la app
      guards/
        auth.guard.ts                   -> exige sesión
        section.guard.ts                -> exige la sección de la ruta (data.section)
      interceptors/
        auth.interceptor.ts             -> agrega Authorization: Bearer y Accept: application/json
        error.interceptor.ts            -> 401 → login; 403, 5xx y sin conexión → modal
      models/
        api.model.ts                    -> ApiResponse<T> (envoltura "data" de los API Resources)
        auth.model.ts                   -> User, LoginResponse, MeResponse, AccountPayload, ChangePasswordPayload
      services/auth.service.ts          -> token, usuario y secciones (signals); login, Mi cuenta y recuperación
    layout/shell/                       -> barra lateral con menú por permisos, encabezado de la página y tarjeta del usuario
    shared/                             -> piezas reutilizables entre módulos
      components/
        modal/                          -> <app-modal>: estructura común de todos los modales
        pager/                          -> <app-pager>: «Mostrando 1–8 de N» y botones de página
        alert-dialog/                   -> modal de aviso/confirmación y sus tipos
        stat-card/                      -> <app-stat-card>: tarjeta de resumen
        skeleton/                       -> <app-skeleton>: bloque de carga animado
        table-skeleton/                 -> <app-table-skeleton>: tabla de carga
      services/alert.service.ts         -> showAlert() / hideAlert()
      utils/
        download.ts                     -> saveBlob(): descarga PDF/Excel con el nombre del backend
        form-errors.ts                  -> applyServerErrors(): errores 422 → controles del formulario
        paginate.ts                     -> paginate() y PAGE_SIZE (8 por página)
        search.ts                       -> matchesSearch(): búsqueda sin acentos ni mayúsculas
        sort.ts                         -> TableSort (orden por columna) y dateValue()
    features/                           -> una carpeta por módulo
      auth/auth-layout/                 -> <app-auth-layout>: panel amarillo de marca + tarjeta del formulario (login y recuperación)
      auth/login/                       -> pantalla de login (sus estilos los comparte forgot-password)
      auth/forgot-password/             -> recuperación de contraseña
      home/                             -> panel de inicio
      account/account-dialog/           -> "Mi cuenta": datos, foto y contraseña del usuario logueado
      products/
        products.service.ts             -> llamadas a /products
        product.model.ts                -> Product, ProductPayload
        products-list/                  -> tabla, buscador, orden, paginación, acciones y descargas
        product-form/                   -> alta y edición (modal)
        product-detail/                 -> detalle (modal)
      profiles/                         -> misma estructura: profiles-list, profile-form, profile-detail
      users/                            -> misma estructura: users-list, user-form, user-detail
      audit-log/
        audit.service.ts                -> llamadas a /audit-logs (paginado)
        audit.model.ts                  -> AuditLog y etiquetas de acciones y módulos
        audit-list/                     -> tabla con filtro por módulo y paginación
        audit-changes/                  -> comparación anterior/actual (modal)
```

Todos los componentes son **standalone** (sin `NgModule`): cada uno declara en `imports` lo que usa su plantilla.

## Rutas y permisos

| Ruta | Componente | Guards | Sección requerida |
|---|---|---|---|
| `/login` | `LoginComponent` | — | — |
| `/recuperar` | `ForgotPasswordComponent` | — | — |
| `/` | `ShellComponent` → `HomeComponent` | `authGuard` | — |
| `/productos` | `ProductsListComponent` | `authGuard` (heredado) + `sectionGuard` | `productos` |
| `/usuarios` | `UsersListComponent` | `authGuard` (heredado) + `sectionGuard` | `usuarios` |
| `/perfiles` | `ProfilesListComponent` | `authGuard` (heredado) + `sectionGuard` | `perfiles` |
| `/bitacora` | `AuditListComponent` | `authGuard` (heredado) + `sectionGuard` | `bitacora` |
| `**` | redirige a `/` | — | — |

- Las pantallas protegidas son **hijas del Shell**, así heredan la barra lateral y el `authGuard`.
- Cada ruta se carga bajo demanda (`loadComponent`): el código de un módulo se descarga solo cuando el usuario entra.
- `sectionGuard` lee la sección de `data: { section: '...' }`. Si el usuario no la tiene, lo manda a `/`.
- `data.heading` y `data.subtitle` dan el título y el subtítulo que muestra el Shell en el encabezado de cada página.
- El **menú** (`ShellComponent`) solo muestra las secciones que el usuario tiene. Es un `computed()` sobre `AuthService.sections`, así que se actualiza solo.

> El frontend solo **oculta** lo que el usuario no puede usar. Quien realmente protege los datos es el backend: el middleware `section:<clave>` responde 403 aunque alguien llame la API directamente.

### Agregar una pantalla protegida

```ts
// app.routes.ts, dentro de children del Shell
{
  path: 'usuarios',
  canActivate: [sectionGuard],
  data: { section: 'usuarios', heading: 'Usuarios', subtitle: 'Gestiona el acceso de las personas de tu equipo.' },
  loadComponent: () =>
    import('./features/users/users-list/users-list.component').then((m) => m.UsersListComponent),
},
```

## Sesión y autenticación

`AuthService` guarda la sesión en tres partes:

| Dato | Dónde | Para qué |
|---|---|---|
| Token | `localStorage` (`tap_token`) | Sobrevive a recargas; lo agrega el interceptor a cada petición |
| Usuario | signal `user` | Tarjeta del Shell: foto, nombre y perfiles |
| Secciones | signal `sections` | Menú y `sectionGuard` |

**Flujo:**

1. **Login:** `POST /auth/login` → guarda el token, el usuario y las secciones.
2. **Recarga de página:** las signals se pierden, pero el token sigue en `localStorage`. El guard llama a `loadSession()`, que pide `GET /auth/me` para recuperar el usuario y las secciones. Si el token ya no sirve, limpia la sesión y manda al login.
3. **Logout:** `POST /auth/logout` (revoca el token en el backend), limpia la sesión y manda al login. Limpia la sesión aunque la petición falle.
4. **Token vencido** (8 horas): la API responde 401 y el interceptor de errores manda al login.
5. **Recuperar contraseña** (`/recuperar`, enlazada desde el login): pide el correo y llama a `POST /auth/forgot-password`. El 422 (correo no registrado) se muestra en el campo; el 503 lo muestra el interceptor.

### Mi cuenta

Al hacer clic en la tarjeta del usuario (arriba a la derecha) se abre `AccountDialogComponent`, con dos formularios:

| Formulario | Campos | Endpoint |
|---|---|---|
| Datos | nombre, teléfono (`+código`) y foto | `PUT /auth/me` y, si se eligió foto, `POST /auth/me/photo` después (`switchMap`) |
| Contraseña | actual, nueva (mín. 8, letras y números) y confirmación (validador de grupo `passwordsMatch`) | `PUT /auth/me/password` |

Al guardar los datos, `AuthService` actualiza la signal `user` con la respuesta, así la tarjeta del Shell cambia sin recargar. El correo y los perfiles no se editan aquí: los cambia un administrador desde Usuarios.

## Manejo de errores

`error.interceptor.ts` revisa todas las respuestas con error:

| Estado | Qué pasa |
|---|---|
| **401** | Limpia la sesión y manda al login (excepto en el propio login, que muestra su mensaje en el formulario) |
| **403** | Modal amarillo "Sin permiso" con el mensaje del backend |
| **422** | No hace nada global: cada formulario pone los errores en sus campos con `applyServerErrors()` |
| **5xx** | Modal rojo con el mensaje del backend (por ejemplo, el 503 de recuperar contraseña); si no trae mensaje, "Ocurrió un error en el servidor" |
| **0** | Modal rojo "No se pudo conectar con el servidor" (backend apagado o bloqueado por CORS) |

El error se vuelve a lanzar (`throwError`), así cada componente puede reaccionar además del aviso global (por ejemplo, quitar el skeleton o reactivar el botón).

## Modales

Todos los modales (formularios, detalles, Mi cuenta, bitácora y confirmaciones de eliminar) usan **`<app-modal>`** dentro de un `MatDialog`:

```html
<app-modal size="lg" eyebrow="Productos" title="Detalle de producto" subtitle="Información del producto.">
  <!-- cuerpo -->
  <ng-container modal-actions>
    <button class="btn btn-primary" type="button" mat-dialog-close>Cerrar</button>
  </ng-container>
</app-modal>
```

| Input | Tipo | Por defecto | Descripción |
|---|---|---|---|
| `title` | `string` | — | Título (obligatorio) |
| `size` | `sm` · `md` · `lg` · `xl` · `xxl` | `lg` | Ancho: 380 / 480 / 560 / 720 / 900 px (con `dialogRef.updateSize()`) |
| `eyebrow` | `string` | — | Texto pequeño sobre el título (el módulo) |
| `subtitle` | `string` | — | Texto debajo del título |
| `hideClose` | `boolean` | `false` | Oculta el botón de cerrar |
| `footerLine` | `boolean` | `true` | Línea sobre los botones |
| `closeDisabled` | `boolean` | `false` | Deshabilita cerrar (por ejemplo, mientras se elimina) |

- El cuerpo va por `<ng-content>` y los botones por `<ng-container modal-actions>`; si no hay botones, el pie no se muestra.
- `app.config.ts` fija para todos los diálogos un ancho y alto máximos de `100vw/100vh - 32px`.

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
| `detail` | `AlertDetail` | — | Confirmación detallada: muestra el registro (`code`, `name`, `meta`) y un aviso (`warningTitle`, `warningText`) dentro de un `<app-modal>`. Se usa al eliminar |

- Solo hay **una alerta abierta a la vez**: abrir otra cierra la anterior. Por eso, si el `onConfirm` de una confirmación falla, el modal de error del interceptor la reemplaza.
- `hideAlert()` cierra la alerta abierta.

## Componentes compartidos

| Componente | Inputs | Uso |
|---|---|---|
| `<app-stat-card>` | `label`, `value`, `hint`, `highlight`, `loading` | Tarjeta de resumen (total de productos, usuarios, perfiles y movimientos). Con `loading` el número se muestra como skeleton |
| `<app-skeleton>` | `width`, `height`, `radius` | Bloque gris animado que ocupa el lugar del contenido mientras carga. La animación se apaga con `prefers-reduced-motion` |
| `<app-table-skeleton>` | `rows` (5), `columns` (5) | Tabla de carga de los listados |
| `<app-pager>` | `[(page)]` (`model`), `total`, `pageSize` (8), `label` | Pie de los listados: «Mostrando 1–8 de 20 productos», Anterior, hasta 5 números y Siguiente. Si la página actual deja de existir (por ejemplo, al eliminar el último registro), regresa a la última con un `effect` |

**Estados de carga:**

- Listados: `<app-table-skeleton>` y la tarjeta con `loading` mientras llega la respuesta.
- Modales: skeletons en las secciones de Nuevo/Editar perfil y en Detalle/Editar usuario.
- Botones: la clase `.is-loading` muestra un spinner; se usa en las descargas PDF/Excel, en guardar y en eliminar, junto con `[disabled]`. El estado se limpia con `finalize`, salga bien o mal la petición.

## Utilidades compartidas

| Función | Archivo | Uso |
|---|---|---|
| `saveBlob(res, nombreRespaldo)` | `shared/utils/download.ts` | Descarga un archivo pedido con `responseType: 'blob'` y `observe: 'response'`. Usa el nombre del header `Content-Disposition` (`productos-20261207-012621.pdf`); si no llega, usa el de respaldo |
| `applyServerErrors(form, err)` | `shared/utils/form-errors.ts` | Pone cada error 422 de Laravel (`errors.campo[0]`) en el control con el mismo nombre, como error `server`. La plantilla lo muestra con `getError('server')` |
| `matchesSearch(term, ...valores)` | `shared/utils/search.ts` | `true` si algún valor contiene el término, sin importar acentos ni mayúsculas. Lo usan los buscadores de productos, usuarios y perfiles (`computed` sobre la lista ya cargada) |
| `paginate(items, page)` | `shared/utils/paginate.ts` | Devuelve solo los elementos de la página (`PAGE_SIZE` = 8) |
| `new TableSort<T, K>(valores)` | `shared/utils/sort.ts` | Orden por columna con signals (`key`, `direction`). `toggle(col)`: asc → desc → sin orden; `apply(lista)`: copia ordenada (números restando, textos con `Intl.Collator('es')`); `ariaSort(col)`: valor de `aria-sort` del encabezado |
| `dateValue('DD/MM/YYYY HH:MM')` | `shared/utils/sort.ts` | Convierte la fecha de la API en timestamp para ordenarla cronológicamente |

**Flujo de los listados** (productos, usuarios y perfiles): `lista → filtered (buscador) → sorted (TableSort) → paged (paginate)`, cada paso un `computed`. Buscar u ordenar regresa a la página 1.

## Estilos

- **Tema claro de Angular Material** definido en `styles.scss` con `mat.theme` (paleta amarilla, fuente Inter) y `mat.dialog-overrides` (fondo blanco, esquinas de 16px, sin el tope de 560px de M3). No se usa un tema precompilado.
- **`styles.scss`** define las variables de la marca (`--tap-yellow`, `--bg`, `--border`, `--danger-bg`, `--radius-btn`…) y las clases globales:
  - página y listados: `.page`, `.stats`, `.search`, `.card`, `.card-header`, `.table`, `.table-footer`, `.chip`, `.pager`; encabezados ordenables con `.sort-btn` (la flecha ↕ ↑ ↓ sale de `th[aria-sort]` por CSS);
  - botones: `.btn` (`-primary`, `-soft`, `-neutral`, `-danger`, `-danger-solid`, `-sm`) y `.is-loading`;
  - contenido de modales: `.modal-box`, `.info-grid`, `.modal-hero`, `.field`, `.input`, `.input-group`, `.field-error`, `.upload`, `.option-card`, `.detail-fields`, `.danger-box`, `.compare`.
- Las clases de los modales son globales porque el CSS encapsulado de `<app-modal>` no alcanza el contenido proyectado.
- Fuente **Inter** (Google Fonts) e íconos **Material Icons** y **Material Icons Outlined**, cargados en `index.html`.
- Referencias visuales de cada modal en [`docs/diseño/`](../docs/diseño/) (adaptadas de oscuro a fondo blanco).

## Estado de las pantallas

| Pantalla | Estado |
|---|---|
| Login | ✅ Layout de dos columnas (`<app-auth-layout>`: panel de marca a la izquierda, se oculta en menos de 900 px), formulario reactivo con `.field`/`.input`, validación de correo y mensaje de error del backend |
| Recuperar contraseña | ✅ Mismo layout que el login; pide el correo, muestra el 422 en el campo y el mensaje de éxito |
| Layout (Shell) | ✅ Menú por permisos, encabezado con título por ruta, tarjeta del usuario (foto, nombre, perfiles) que abre Mi cuenta, cerrar sesión |
| Mi cuenta | ✅ Edita nombre, teléfono y foto; cambia la contraseña con la actual y confirmación |
| Productos | ✅ Tarjeta de total, buscador, tabla (código, nombre, precio, fecha) con orden por columna y paginación, Ver / Editar / Eliminar en modal, alta, descarga PDF y Excel |
| Usuarios | ✅ Tarjeta de total, buscador, tabla (código, usuario, nombre, perfil, fecha) con orden por columna (menos perfil) y paginación, Detalle / Editar / Eliminar, alta con foto y perfiles, descarga PDF y Excel |
| Perfiles | ✅ Tarjeta de total, buscador, tabla (código, nombre, fecha) con orden por columna y paginación, detalle en modal con secciones, Editar / Eliminar, alta con secciones, descarga PDF y Excel |
| Bitácora | ✅ Tarjeta de movimientos, filtro por módulo, tabla paginada y comparación anterior/actual en modal |
