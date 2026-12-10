# Picala - Red social futbolera

Trabajo Práctico N.º 2 de **Programación IV** (2026, 2.º cuatrimestre).

Picala es una red social donde los usuarios publican, reaccionan con "Me gusta", comentan, guardan y comparten publicaciones sobre fútbol. El proyecto está dividido en dos aplicaciones: un **frontend en Angular** y un **backend en NestJS** conectado a **MongoDB**.

**Autor:** Juan Pablo Mora

---

## Tecnologías

| Capa | Tecnologías |
| --- | --- |
| Frontend | Angular 22 (componentes standalone, lazy loading), TypeScript, RxJS, PWA (Service Worker) |
| Backend | NestJS 12, Mongoose, class-validator, JWT (`@nestjs/jwt`), bcryptjs, Multer |
| Base de datos | MongoDB Atlas |
| Imágenes | Cloudinary |
| Deploy del backend | Render |

---

## Estructura del repositorio

```
.
├── client/                  # Aplicación Angular
│   ├── public/              # Favicon, logo, íconos y manifest de la PWA
│   └── src/app/
│       ├── components/      # navbar, publicacion-card, modal-compartir, aviso-exito
│       ├── directives/      # Directivas propias
│       ├── guards/          # authGuard y adminGuard
│       ├── interceptors/    # Manejo global de errores 401
│       ├── pages/           # Pantallas de la aplicación
│       ├── pipes/           # Pipes propias
│       └── services/        # Comunicación con la API
└── server/                  # API NestJS
    └── src/
        ├── autenticacion/   # Registro, login, JWT, autorizar y refrescar
        ├── usuarios/        # Administración de usuarios (solo administradores)
        ├── perfiles/        # Perfiles públicos y visitas
        ├── publicaciones/   # Publicaciones, me gusta, guardados y compartidos
        ├── comentarios/     # Comentarios de cada publicación
        ├── estadisticas/    # Rutas para los gráficos del dashboard
        └── cloudinary/      # Subida y borrado de imágenes
```

---

## Funcionalidades por sprint

### Sprint 1 - Base del proyecto
- Proyectos creados en Angular y NestJS, con favicon propio.
- Registro con validaciones, imagen de perfil y perfil por defecto "usuario".
- Login por correo o nombre de usuario; la contraseña se guarda encriptada con bcrypt.

### Sprint 2 - Publicaciones
- Alta, listado y baja lógica de publicaciones, con imagen opcional.
- Ordenamiento por fecha o por cantidad de "Me gusta", con paginación por `offset` y `limit`.
- Dar y quitar "Me gusta" (uno por usuario).
- Mi Perfil con los datos del usuario y sus últimas 3 publicaciones con comentarios.

### Sprint 3 - Comentarios y sesión
- Página de detalle de la publicación con comentarios paginados ("Cargar más").
- Edición de comentarios propios, marcados como editados.
- JWT con vencimiento de 15 minutos, pantalla de carga que valida el token y modal para extender la sesión.
- Redirección al login ante cualquier error 401.

### Sprint 4 - Administración
- Administradores: baja de cualquier publicación, alta, baja y rehabilitación de usuarios.
- Dashboard de estadísticas con filtro por período: publicaciones por usuario, comentarios por día y comentarios por publicación.
- PWA, 3 pipes propias y 3 directivas propias.

### Sprint 5 - Perfiles, scroll infinito y nuevas estadísticas
- Perfil de otros usuarios accesible desde su foto o su nombre, con sus datos y sus últimas 3 publicaciones. El administrador conserva la baja lógica.
- Scroll infinito en el feed con una directiva propia basada en `IntersectionObserver`.
- Nuevos gráficos: ingresos por usuario, visitas a perfiles (sin contar las propias) y "Me gusta" otorgados por día.
- Las estadísticas se calculan en hora de Argentina.

### Sprint 6 - Guardados y compartidos
- Guardar y quitar publicaciones de guardados, indicando el estado en cada tarjeta.
- Pantalla de Guardados.
- Compartir una publicación con otro usuario desde un modal con buscador.
- Pantalla de Compartidos, que muestra quién compartió cada publicación y cuándo.
- Nuevos ordenamientos: más guardadas y más compartidas.

---

## Pipes y directivas propias

| Tipo | Nombre | Uso |
| --- | --- | --- |
| Pipe | `nombreCompleto` | Une nombre y apellido de un usuario |
| Pipe | `inicialNombre` | Muestra la inicial cuando no hay foto de perfil |
| Pipe | `cantidadCompacta` | Abrevia números grandes (por ejemplo, 1,2 mil) |
| Directiva | `appAutoFoco` | Da foco automático a un campo al aparecer |
| Directiva | `appImagenRespaldo` | Reemplaza una imagen que no carga por un avatar de respaldo |
| Directiva | `appResaltarPropio` | Resalta los comentarios del usuario logueado |
| Directiva | `appScrollInfinito` | Avisa cuando el final del feed entra en pantalla |

---

## API (prefijo `/api`)

Las rutas marcadas con "Token" requieren el encabezado `Authorization: Bearer <token>`.

### Autenticación
| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/autenticacion/registro` | Público | Registro con imagen de perfil |
| POST | `/autenticacion/login` | Público | Devuelve el JWT y los datos del usuario |
| POST | `/autenticacion/autorizar` | Token | Valida el token y devuelve el usuario |
| POST | `/autenticacion/refrescar` | Token | Emite un token nuevo de 15 minutos |
| GET / PUT | `/autenticacion/mi-perfil` | Token | Ver y editar el perfil propio |

### Publicaciones
| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/publicaciones` | Público | Listado con `offset`, `limit`, `orden` y `usuarioId` |
| POST | `/publicaciones` | Token | Crear publicación (imagen opcional) |
| GET | `/publicaciones/:id` | Público | Detalle de una publicación |
| DELETE | `/publicaciones/:id` | Token | Baja lógica (autor o administrador) |
| POST / DELETE | `/publicaciones/:id/me-gusta` | Token | Dar o quitar "Me gusta" |
| GET | `/publicaciones/mis-ultimas` | Token | Últimas 3 publicaciones propias |
| POST | `/publicaciones/:id/guardar` | Token | Guardar publicación |
| POST | `/publicaciones/:id/quitar-guardado` | Token | Quitar de guardados |
| GET | `/publicaciones/guardadas` | Token | Publicaciones guardadas |
| POST | `/publicaciones/:id/compartir` | Token | Compartir con otro usuario (`receptorId` en el body) |
| GET | `/publicaciones/compartidas-conmigo` | Token | Publicaciones compartidas conmigo y quién lo hizo |

Valores de `orden`: `recientes`, `antiguas`, `mas-gustados`, `mas-guardados`, `mas-compartidos`.

### Comentarios
| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/publicaciones/:id/comentarios` | Público | Comentarios paginados, más recientes primero |
| POST | `/publicaciones/:id/comentarios` | Token | Crear comentario |
| PUT | `/publicaciones/:id/comentarios/:comentarioId` | Token | Editar comentario propio |

### Perfiles
| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/perfiles` | Token | Usuarios activos para compartir |
| GET | `/perfiles/:id` | Token | Perfil público de un usuario (registra la visita) |

### Usuarios (solo administradores)
| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/usuarios` | Listado de usuarios |
| POST | `/usuarios` | Alta de usuario con perfil "usuario" o "administrador" |
| DELETE | `/usuarios/:id` | Baja lógica (deshabilitar) |
| POST | `/usuarios/:id/habilitar` | Alta lógica (rehabilitar) |

### Estadísticas (solo administradores)
Todas reciben `desde` y `hasta` con formato `AAAA-MM-DD`.

| Ruta | Gráfico |
| --- | --- |
| `/estadisticas/publicaciones-por-usuario` | Barras horizontales |
| `/estadisticas/comentarios-por-dia` | Línea |
| `/estadisticas/comentarios-por-publicacion` | Torta |
| `/estadisticas/ingresos-por-usuario` | Columnas |
| `/estadisticas/visitas-por-perfil` | Dona |
| `/estadisticas/me-gusta-por-dia` | Área |

---

## Instalación y ejecución local

Requisitos: Node.js 22 o superior, npm y una base de datos en MongoDB Atlas.

### 1. Backend

```bash
cd server
npm install
```

Crear el archivo `server/.env` con estas variables:

```env
MONGODB_URI=mongodb+srv://<usuario>:<contraseña>@<cluster>.mongodb.net/<base>?retryWrites=true&w=majority
PORT=3000
JWT_SECRET=<clave-secreta>
CLOUDINARY_CLOUD_NAME=<cloud-name>
CLOUDINARY_API_KEY=<api-key>
CLOUDINARY_API_SECRET=<api-secret>
FRONTEND_URL=<url-del-frontend-desplegado>
```

En MongoDB Atlas hay que habilitar la IP desde la que se conecta el servidor (Network Access).

```bash
npm run start:dev
```

La API queda disponible en `http://localhost:3000/api`.

### 2. Frontend

```bash
cd client
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200`. La URL de la API se configura en `client/src/environments/`.

### Primer administrador

Todo usuario registrado tiene el perfil "usuario". Para crear el primer administrador, cambiar el campo `perfil` a `administrador` en la colección `usuarios` desde MongoDB Atlas. Desde ahí, ese administrador puede crear otros desde el dashboard.

---

## Colecciones de MongoDB

| Colección | Contenido |
| --- | --- |
| `usuarios` | Datos, perfil (usuario o administrador) y estado activo |
| `publicaciones` | Título, mensaje, imagen, autor, `meGusta`, `guardadoPor`, `cantidadCompartidos` y estado |
| `comentarios` | Contenido, autor, publicación y marca de editado |
| `ingresos` | Un registro por cada login correcto |
| `visitas_perfil` | Visitas al perfil de otro usuario |
| `me_gusta_registros` | Fecha de cada "Me gusta" otorgado |
| `compartidos` | Quién compartió qué publicación y con quién |
