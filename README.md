# GoldMetal App — Frontend web (React + Vite)

## Cómo correrlo
```bash
npm install
npm run dev      # abre http://localhost:5173
npm run build    # versión de producción en /dist
```

## Conexión con el backend

Todos los módulos (login, usuarios, roles, empleados, clientes, proveedores, minas, leyes, compras, insumos, pedidos, abonos, producción, ventas y dashboard) funcionan contra la API del backend, que guarda en Supabase (PostgreSQL).
La URL de la API se configura en `.env` (`VITE_API_URL=http://localhost:3000/api`, ver `.env.example`).
Antes de abrir la web, enciende el backend (carpeta `goldmetals-backend`, ver su README).

## Estructura (arquitectura Feature-Based, según el documento ARQUITECTURAS)

El código se organiza por **funcionalidades** (features) y no por tipo de archivo.
Lo que usan varios módulos vive en `shared/`.

```
goldmetals-web/
├── src/
│   ├── features/                 # Funcionalidades de la aplicación (cada una con pages/, y según el caso components/, hooks/ y services/)
│   │   ├── auth/                 # Login, recuperación y verificación de correo
│   │   ├── dashboard/            # components/ hooks/ services/ pages/
│   │   ├── roles/ usuarios/ empleados/ clientes/ proveedores/
│   │   ├── minas/ leyes/ compras/ insumos/ insumosOro/ insumosPolimetalicos/
│   │   ├── legal/                # Licencias y reconocimientos (página pública /licencias): pages/ components/ data/
│   │   ├── pedidos/ abonos/ produccion/ ventas/
│   │   └── perfil/ configuracion/
│   │
│   ├── shared/                   # Recursos compartidos entre funcionalidades
│   │   ├── components/           # Modal, Tabla, Listado, Sidebar, Migas, LayoutApp, botones...
│   │   ├── hooks/                # useAuth, usePermisos, usePaginacion, usePreciosDia, useListaApi...
│   │   ├── utils/                # validaciones, listados (Excel), documentos, fechas, menu...
│   │   ├── services/             # api (cliente HTTP), permisos, precios, paises, documentos...
│   │   ├── styles/               # styles.css, ux.css, perfil.css y legal.css
│   │   └── contexts/             # AuthContext
│   │
│   ├── App.jsx                   # Componente principal (tema claro/oscuro)
│   ├── index.jsx                 # Punto de entrada de la aplicación
│   └── routes.jsx                # Configuración de rutas (React Router)
│
├── public/                       # Archivos estáticos (favicon, logos, legal/THIRD-PARTY-NOTICES.txt)
├── scripts/                      # generar-avisos.mjs (inventario de licencias de producción)
├── .env                          # Variables de entorno
├── .gitignore                    # Archivos ignorados por Git
├── package.json                  # Dependencias y scripts
└── README.md                     # Documentación del proyecto
```

### Reglas
- **Dentro de cada feature**: `pages/` (pantallas), `components/` (piezas propias del módulo), `hooks/` y `services/` (acceso a datos: llamadas a la API del backend).
- Los imports usan el alias `@` (= `src`): `import Modal from '@/shared/components/Modal.jsx'`. Entre archivos de la misma carpeta se usa `./`.
- Un componente que empiece a usarse en más de un módulo se sube a `shared/components/`.
- Los logos están en `public/` y se usan por URL (`/logo-dark.png`).
- **Qué va en `shared/` y qué en un feature**: si lo usan varias funcionalidades (o la propia base de la app: sesión, layout, permisos) va en `shared/`; si lo usa una sola, va dentro de esa funcionalidad (ej.: `Captcha` en `features/auth/components/`, `usePreciosDia` en `features/pedidos/hooks/`).
- **Dependencias entre capas**: `shared/` nunca importa de `features/`. Una funcionalidad puede consumir los `services/` de otra (son su API de datos), pero no sus `components/`, `pages/` ni `hooks/`; si dos módulos necesitan el mismo componente, se sube a `shared/components/`.
- Sin datos de ejemplo: todos los módulos leen de la API; no hay `*Mock` ni `*.semilla` ni almacén en localStorage.
- Mapa de dónde quedó cada archivo: `MIGRACION_ESTRUCTURA.md`.

## Acceso (Login)
- Al abrir la app se pide iniciar sesión; sin sesión todas las rutas redirigen a `/ingresar`.
- No hay registro público: las cuentas las crea el administrador desde el módulo Usuarios (o al darle acceso a un empleado, que confirma su correo con un código).
- El Login valida contra el backend; la contraseña nunca se guarda en el navegador, solo el token (JWT).
- "Recordarme" mantiene la sesión al cerrar el navegador (localStorage); sin marcarlo, se cierra con el navegador (sessionStorage).
- El administrador principal se crea con `npm run crear-admin` en el backend.

## Roles, permisos y privilegios

- **Administrador**: ve y edita todo (rol de sistema, no se puede modificar ni eliminar).
- **Contador** y **Abogado**: solo ven información general y descargan documentos; no ven precios, cantidades ni estadísticas, y no acceden a Roles ni Usuarios.
- Los permisos se administran en el módulo **Roles** (matriz módulo × privilegio + información sensible). La lógica está en `src/shared/services/permisos.js` (el hook en `src/shared/hooks/usePermisos.js`) y el backend vuelve a validar cada permiso en cada petición.

## Licencias y reconocimientos

- Página pública en `/licencias` (`src/features/legal/`). No requiere sesión, no usa `LayoutApp` ni `RutaPrivada` y `moduloDeRuta` no la trata como módulo con permisos. Se abre desde el enlace «Licencias y reconocimientos» al pie de las pantallas de acceso (`AuthLayout.jsx`).
- El texto, las tablas y los enlaces están en `src/features/legal/data/licencias.js`; ahí se actualizan versiones y licencias.  Las versiones salen de `package-lock.json` (frontend y backend).
- Avisos de terceros: `node scripts/generar-avisos.mjs` (con `npm install` hecho) regenera `public/legal/THIRD-PARTY-NOTICES.txt` con el texto original de LICENSE/NOTICE de cada paquete de producción. Tras `npm run build` queda en `dist/legal/`. Sin `node_modules` el script marca el texto como PENDIENTE.
