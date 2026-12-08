# Mapa de migración de carpetas

> Documento histórico. Después de la migración se eliminaron los datos de ejemplo (`*Mock`, `*.semilla`, el almacén en localStorage) y las pantallas que ya no se usaban; las filas de esos archivos se quitaron de este mapa. `ventasMock.js` pasó a `ventasHelpers.js` y `clientesMock.js` a `contactosCliente.js`.

Dónde quedó cada archivo al pasar a la estructura Feature-Based (ruta dentro de `src/`).

| Antes | Ahora |
|---|---|
| `auth.js` | `features/auth/services/auth.js` |
| `components/AuthLayout.jsx` | `features/auth/components/AuthLayout.jsx` |
| `components/BotonAnular.jsx` | `shared/components/BotonAnular.jsx` |
| `components/BotonEliminar.jsx` | `shared/components/BotonEliminar.jsx` |
| `components/Cards.jsx` | `features/dashboard/components/Cards.jsx` |
| `components/Charts.jsx` | `features/dashboard/components/Charts.jsx` |
| `components/DocumentoAdjunto.jsx` | `shared/components/DocumentoAdjunto.jsx` |
| `components/DocumentosCargados.jsx` | `shared/components/DocumentosCargados.jsx` |
| `components/HistorialEstados.jsx` | `shared/components/HistorialEstados.jsx` |
| `components/Iconos.jsx` | `shared/components/Iconos.jsx` |
| `components/Listado.jsx` | `shared/components/Listado.jsx` |
| `components/Migas.jsx` | `shared/components/Migas.jsx` |
| `components/Modal.jsx` | `shared/components/Modal.jsx` |
| `components/Permiso.jsx` | `shared/components/Permiso.jsx` |
| `components/Sidebar.jsx` | `shared/components/Sidebar.jsx` |
| `components/Tabla.jsx` | `shared/components/Tabla.jsx` |
| `components/clientes/ClienteForm.jsx` | `features/clientes/components/ClienteForm.jsx` |
| `components/clientes/tiposDocumento.js` | `shared/utils/tiposDocumento.js` |
| `components/compras/CompraFiltros.jsx` | `features/compras/components/CompraFiltros.jsx` |
| `components/compras/CompraForm.jsx` | `features/compras/components/CompraForm.jsx` |
| `components/empleados/EmpleadoFiltros.jsx` | `features/empleados/components/EmpleadoFiltros.jsx` |
| `components/empleados/EmpleadoForm.jsx` | `features/empleados/components/EmpleadoForm.jsx` |
| `components/empleados/RevincularEmpleado.jsx` | `features/empleados/components/RevincularEmpleado.jsx` |
| `components/insumosPolimetalicos/InsumoPolimetalicoForm.jsx` | `features/insumosPolimetalicos/components/InsumoPolimetalicoForm.jsx` |
| `components/pedidos/PedidoForm.jsx` | `features/pedidos/components/PedidoForm.jsx` |
| `components/produccion/HistorialProduccion.jsx` | `features/produccion/components/HistorialProduccion.jsx` |
| `components/produccion/ProduccionFiltros.jsx` | `features/produccion/components/ProduccionFiltros.jsx` |
| `components/proveedores/ProveedorFiltros.jsx` | `features/proveedores/components/ProveedorFiltros.jsx` |
| `components/proveedores/ProveedorForm.jsx` | `features/proveedores/components/ProveedorForm.jsx` |
| `components/roles/RolForm.jsx` | `features/roles/components/RolForm.jsx` |
| `components/ventas/VentaFiltros.jsx` | `features/ventas/components/VentaFiltros.jsx` |
| `components/ventas/VentaForm.jsx` | `features/ventas/components/VentaForm.jsx` |
| `data/clientesMock.js` | `features/clientes/services/contactosCliente.js` |
| `data/compras.js` | `features/compras/services/compras.js` |
| `data/insumosVinculos.js` | `features/insumos/services/insumosVinculos.js` |
| `data/ventasMock.js` | `features/ventas/services/ventasHelpers.js` |
| `main.jsx` | `index.jsx` |
| `pages/Dashboard.jsx` | `features/dashboard/pages/Dashboard.jsx` |
| `pages/Login.jsx` | `features/auth/pages/Login.jsx` |
| `pages/clientes/Clientes.jsx` | `features/clientes/pages/Clientes.jsx` |
| `pages/clientes/ConsultarCliente.jsx` | `features/clientes/pages/ConsultarCliente.jsx` |
| `pages/clientes/EditarCliente.jsx` | `features/clientes/pages/EditarCliente.jsx` |
| `pages/clientes/RegistrarCliente.jsx` | `features/clientes/pages/RegistrarCliente.jsx` |
| `pages/compras/Compras.jsx` | `features/compras/pages/Compras.jsx` |
| `pages/compras/ConsultarCompra.jsx` | `features/compras/pages/ConsultarCompra.jsx` |
| `pages/compras/EditarCompra.jsx` | `features/compras/pages/EditarCompra.jsx` |
| `pages/compras/RegistrarCompra.jsx` | `features/compras/pages/RegistrarCompra.jsx` |
| `pages/empleados/ConsultarEmpleado.jsx` | `features/empleados/pages/ConsultarEmpleado.jsx` |
| `pages/empleados/EditarEmpleado.jsx` | `features/empleados/pages/EditarEmpleado.jsx` |
| `pages/empleados/Empleados.jsx` | `features/empleados/pages/Empleados.jsx` |
| `pages/empleados/RegistrarEmpleado.jsx` | `features/empleados/pages/RegistrarEmpleado.jsx` |
| `pages/insumos/Insumos.jsx` | `features/insumos/pages/Insumos.jsx` |
| `pages/insumos/RegistrarInsumo.jsx` | `features/insumos/pages/RegistrarInsumo.jsx` |
| `pages/insumosOro/ConsultarInsumoOro.jsx` | `features/insumosOro/pages/ConsultarInsumoOro.jsx` |
| `pages/insumosPolimetalicos/ConsultarInsumoPolimetalico.jsx` | `features/insumosPolimetalicos/pages/ConsultarInsumoPolimetalico.jsx` |
| `pages/insumosPolimetalicos/EditarInsumoPolimetalico.jsx` | `features/insumosPolimetalicos/pages/EditarInsumoPolimetalico.jsx` |
| `pages/pedidos/ConsultarPedido.jsx` | `features/pedidos/pages/ConsultarPedido.jsx` |
| `pages/pedidos/EditarPedido.jsx` | `features/pedidos/pages/EditarPedido.jsx` |
| `pages/pedidos/Pedidos.jsx` | `features/pedidos/pages/Pedidos.jsx` |
| `pages/pedidos/RegistrarPedido.jsx` | `features/pedidos/pages/RegistrarPedido.jsx` |
| `pages/produccion/ConsultarProduccion.jsx` | `features/produccion/pages/ConsultarProduccion.jsx` |
| `pages/produccion/EditarProduccion.jsx` | `features/produccion/pages/EditarProduccion.jsx` |
| `pages/produccion/Produccion.jsx` | `features/produccion/pages/Produccion.jsx` |
| `pages/proveedores/ConsultarProveedor.jsx` | `features/proveedores/pages/ConsultarProveedor.jsx` |
| `pages/proveedores/EditarProveedor.jsx` | `features/proveedores/pages/EditarProveedor.jsx` |
| `pages/proveedores/Proveedores.jsx` | `features/proveedores/pages/Proveedores.jsx` |
| `pages/proveedores/RegistrarProveedor.jsx` | `features/proveedores/pages/RegistrarProveedor.jsx` |
| `pages/roles/ConsultarRol.jsx` | `features/roles/pages/ConsultarRol.jsx` |
| `pages/roles/EditarRol.jsx` | `features/roles/pages/EditarRol.jsx` |
| `pages/roles/RegistrarRol.jsx` | `features/roles/pages/RegistrarRol.jsx` |
| `pages/roles/Roles.jsx` | `features/roles/pages/Roles.jsx` |
| `pages/usuarios/ConsultarUsuario.jsx` | `features/usuarios/pages/ConsultarUsuario.jsx` |
| `pages/usuarios/EditarUsuario.jsx` | `features/usuarios/pages/EditarUsuario.jsx` |
| `pages/usuarios/RegistrarUsuario.jsx` | `features/usuarios/pages/RegistrarUsuario.jsx` |
| `pages/usuarios/Usuarios.jsx` | `features/usuarios/pages/Usuarios.jsx` |
| `pages/ventas/ConsultarVenta.jsx` | `features/ventas/pages/ConsultarVenta.jsx` |
| `pages/ventas/EditarVenta.jsx` | `features/ventas/pages/EditarVenta.jsx` |
| `pages/ventas/RegistrarVenta.jsx` | `features/ventas/pages/RegistrarVenta.jsx` |
| `pages/ventas/Ventas.jsx` | `features/ventas/pages/Ventas.jsx` |
| `permisos.js` | `shared/services/permisos.js` |
| `styles.css` | `shared/styles/styles.css` |
| `utils/documentos.js` | `shared/utils/documentos.js` |
| `utils/duplicados.js` | `shared/utils/duplicados.js` |
| `utils/listados.js` | `shared/utils/listados.js` |
| `utils/paises.js` | `shared/services/paises.js` |
| `utils/precios.js` | `shared/services/precios.js` |
| `utils/validaciones.js` | `shared/utils/validaciones.js` |
| `ux.css` | `shared/styles/ux.css` |
| `assets/logo-dark.png`, `assets/logo-gold.png` | `public/logo-dark.png`, `public/logo-gold.png` (fuera de `src`) |

## Archivos que se dividieron

| Antes | Ahora |
|---|---|
| `App.jsx` | `App.jsx` (tema), `routes.jsx` (rutas y guardas), `shared/components/LayoutApp.jsx`, `shared/components/TituloPestana.jsx` |
| `data/insumosVinculos.js` | `features/insumos/services/insumosVinculos.js` y `shared/utils/fechas.js` (`formatearFecha`) |
| `usePermisos` (de `permisos.js`) | `shared/hooks/usePermisos.js` |
| `usePaginacion` (de `components/Listado.jsx`) | `shared/hooks/usePaginacion.js` |
| `usePreciosDia` (de `utils/precios.js`) | `shared/hooks/usePreciosDia.js` |
| `useTamano` (de `components/Charts.jsx`) | `features/dashboard/hooks/useTamano.js` |

## Nuevos

- `shared/contexts/AuthContext.jsx` y `shared/hooks/useAuth.js`: contexto de sesión (lo usan Login y Dashboard).
- `vite.config.js` y `jsconfig.json`: alias `@` apuntando a `src`.
- `.env`, `.env.example` y `.gitignore`.
- `main.jsx` pasó a llamarse `index.jsx` (se actualizó `index.html`).
- `features/legal/` (`pages/Licencias.jsx`, `components/TablaLicencias.jsx`, `components/IndiceLicencias.jsx`, `data/licencias.js`), `shared/styles/legal.css`, ruta pública `/licencias` en `routes.jsx`, enlace en `features/auth/components/AuthLayout.jsx`, título de pestaña en `shared/components/Migas.jsx`, `scripts/generar-avisos.mjs` y `public/legal/THIRD-PARTY-NOTICES.txt`.

## Ajuste posterior de arquitectura

| Antes | Ahora |
|---|---|
| `features/auth/services/auth.js` (sesión; lo usaban `shared/` y 4 módulos) | `shared/services/auth.js` |
| `features/insumos/services/inventario.js` (lo usaban 5 módulos) | `shared/services/inventario.js` |
| `features/empleados/components/DarAccesoEmpleado.jsx` (también lo usa clientes) | `shared/components/DarAccesoEmpleado.jsx` |
| `shared/components/Captcha.jsx` (solo lo usa auth) | `features/auth/components/Captcha.jsx` |
| `shared/hooks/usePreciosDia.js` (solo lo usa pedidos) | `features/pedidos/hooks/usePreciosDia.js` |

Se eliminaron, por no estar conectados a ninguna ruta y depender del almacén en localStorage o de datos de ejemplo:
`shared/services/almacen.js`, `claves.js`, `origenes.js`, `shared/hooks/useAlmacen.js`, todos los `*Mock.js` y `*.semilla.js`,
las pantallas antiguas `insumosOro/pages/InsumosOro.jsx` y `EditarInsumoOro.jsx`, `insumosOro/components/InsumoOroForm.jsx`,
`insumosPolimetalicos/pages/InsumosPolimetalicos.jsx` y `RegistrarInsumoPolimetalico.jsx`, `produccion/components/ProduccionForm.jsx`
y `auth/pages/Registro.jsx` (no hay registro público y importaba una función que ya no existía).
