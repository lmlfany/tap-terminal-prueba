# Checklist del PDF

Requisitos del examen y su estado. *(backend)* y *(frontend)* indican en qué parte está implementado cada punto. Instalación y uso en el [README principal](../README.md).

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
- [x] Pruebas unitarias con PHPUnit: permisos (secciones y perfiles) y reglas de precio y teléfono, sin base de datos
- [x] Pruebas Feature con PHPUnit sobre una base `tap_test` ([cómo correrlas](../backend/README.md#pruebas-y-ci))
- [x] CI con GitHub Actions: Pint, pruebas del backend y build del frontend
- [ ] Swagger o Postman
