import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '@/shared/hooks/useAuth.js'
import { moduloDeRuta, puede } from '@/shared/services/permisos.js'
import LayoutApp from '@/shared/components/LayoutApp.jsx'

import Dashboard from '@/features/dashboard/pages/Dashboard.jsx'
import Login from '@/features/auth/pages/Login.jsx'
import Perfil from '@/features/perfil/pages/Perfil.jsx'
import Configuracion from '@/features/configuracion/pages/Configuracion.jsx'
import OlvideClave from '@/features/auth/pages/OlvideClave.jsx'
import RestablecerClave from '@/features/auth/pages/RestablecerClave.jsx'
import VerificarCorreo from '@/features/auth/pages/VerificarCorreo.jsx'
import Licencias from '@/features/legal/pages/Licencias.jsx'

import Roles from "@/features/roles/pages/Roles.jsx";
import RegistrarRol from "@/features/roles/pages/RegistrarRol.jsx";
import ConsultarRol from "@/features/roles/pages/ConsultarRol.jsx";
import EditarRol from "@/features/roles/pages/EditarRol.jsx";

import Usuarios from "@/features/usuarios/pages/Usuarios.jsx";
import RegistrarUsuario from "@/features/usuarios/pages/RegistrarUsuario.jsx";
import ConsultarUsuario from "@/features/usuarios/pages/ConsultarUsuario.jsx";
import EditarUsuario from "@/features/usuarios/pages/EditarUsuario.jsx";

import Compras from '@/features/compras/pages/Compras.jsx'
import RegistrarCompra from '@/features/compras/pages/RegistrarCompra.jsx'
import ConsultarCompra from '@/features/compras/pages/ConsultarCompra.jsx'
import EditarCompra from '@/features/compras/pages/EditarCompra.jsx'

import Minas from '@/features/minas/pages/Minas.jsx'
import Leyes from '@/features/leyes/pages/Leyes.jsx'
import Abonos from '@/features/abonos/pages/Abonos.jsx'
import RegistrarAbono from '@/features/abonos/pages/RegistrarAbono.jsx'
import ConsultarAbono from '@/features/abonos/pages/ConsultarAbono.jsx'
import Proveedores from '@/features/proveedores/pages/Proveedores.jsx'
import RegistrarProveedor from '@/features/proveedores/pages/RegistrarProveedor.jsx'
import ConsultarProveedor from '@/features/proveedores/pages/ConsultarProveedor.jsx'
import EditarProveedor from '@/features/proveedores/pages/EditarProveedor.jsx'

import Produccion from '@/features/produccion/pages/Produccion.jsx'
import ConsultarProduccion from '@/features/produccion/pages/ConsultarProduccion.jsx'
import EditarProduccion from '@/features/produccion/pages/EditarProduccion.jsx'

import Empleados from "@/features/empleados/pages/Empleados.jsx";
import RegistrarEmpleado from "@/features/empleados/pages/RegistrarEmpleado.jsx";
import ConsultarEmpleado from "@/features/empleados/pages/ConsultarEmpleado.jsx";
import EditarEmpleado from "@/features/empleados/pages/EditarEmpleado.jsx";

import Ventas from "@/features/ventas/pages/Ventas.jsx";
import RegistrarVenta from "@/features/ventas/pages/RegistrarVenta.jsx";
import ConsultarVenta from "@/features/ventas/pages/ConsultarVenta.jsx";
import EditarVenta from "@/features/ventas/pages/EditarVenta.jsx";

import Clientes from "@/features/clientes/pages/Clientes.jsx";
import RegistrarCliente from "@/features/clientes/pages/RegistrarCliente.jsx";
import ConsultarCliente from "@/features/clientes/pages/ConsultarCliente.jsx";
import EditarCliente from "@/features/clientes/pages/EditarCliente.jsx";

import Pedidos from "@/features/pedidos/pages/Pedidos.jsx";
import RegistrarPedido from "@/features/pedidos/pages/RegistrarPedido.jsx";
import ConsultarPedido from "@/features/pedidos/pages/ConsultarPedido.jsx";
import EditarPedido from "@/features/pedidos/pages/EditarPedido.jsx";

import Insumos from "@/features/insumos/pages/Insumos.jsx";
import RegistrarInsumo from "@/features/insumos/pages/RegistrarInsumo.jsx";
import ConsultarInsumoOro from "@/features/insumosOro/pages/ConsultarInsumoOro.jsx";

import ConsultarInsumoPolimetalico from "@/features/insumosPolimetalicos/pages/ConsultarInsumoPolimetalico.jsx";
import EditarInsumoPolimetalico from "@/features/insumosPolimetalicos/pages/EditarInsumoPolimetalico.jsx";

// Solo entra al sistema quien haya iniciado sesión.
// Además valida que el rol tenga permiso para la pantalla (módulo + acción de la ruta).
function RutaPrivada() {
  const { pathname } = useLocation()
  const { haySesion } = useAuth()
  if (!haySesion) return <Navigate to="/ingresar" replace />

  const { modulo, accion } = moduloDeRuta(pathname)
  if (modulo && modulo !== 'dashboard' && !puede(modulo, accion)) return <Navigate to="/dashboard" replace />

  return <Outlet />
}

// Las pantallas de acceso siempre están disponibles.
function RutaPublica() {
  return <Outlet />
}

// Todas las rutas de la aplicación. Cada módulo vive en src/features/<modulo>.
export default function AppRoutes({ theme, onToggleTheme }) {
  return (
    <Routes>

      <Route element={<RutaPublica />}>
        {/* LOGIN */}
        <Route path="/ingresar" element={<Login />} />

        {/* RECUPERAR CONTRASEÑA */}
        <Route path="/olvide-clave" element={<OlvideClave />} />
        <Route path="/restablecer-clave" element={<RestablecerClave />} />

        {/* CONFIRMAR EL CORREO (empleados nuevos con acceso: escriben el código que les llegó) */}
        <Route path="/verificar-correo" element={<VerificarCorreo />} />

        {/* LICENCIAS Y RECONOCIMIENTOS (página pública y estática, sin sesión ni LayoutApp) */}
        <Route path="/licencias" element={<Licencias />} />
      </Route>

      <Route element={<RutaPrivada />}>
        <Route element={<LayoutApp />}>

          {/* DASHBOARD */}
          <Route
            path="/dashboard"
            element={<Dashboard theme={theme} onToggleTheme={onToggleTheme} />}
          />

          {/* MI PERFIL Y CONFIGURACIÓN (cualquier usuario con sesión) */}
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/configuracion" element={<Configuracion theme={theme} onToggleTheme={onToggleTheme} />} />

          {/* ROLES */}
          <Route path="/roles" element={<Roles />} />
          <Route path="/roles/registrar" element={<RegistrarRol />} />
          <Route path="/roles/consultar/:id" element={<ConsultarRol />} />
          <Route path="/roles/editar/:id" element={<EditarRol />} />

          {/* USUARIOS */}
          <Route path="/usuarios" element={<Usuarios />} />
          <Route path="/usuarios/registrar" element={<RegistrarUsuario />} />
          <Route path="/usuarios/consultar/:id" element={<ConsultarUsuario />} />
          <Route path="/usuarios/editar/:id" element={<EditarUsuario />} />

          {/* COMPRAS */}
          <Route path="/compras" element={<Compras />} />
          <Route path="/compras/registrar" element={<RegistrarCompra />} />
          <Route path="/compras/consultar/:id" element={<ConsultarCompra />} />
          <Route path="/compras/editar/:id" element={<EditarCompra />} />

          {/* MINAS Y ACOPIOS (un solo módulo para ambos) */}
          <Route path="/minas" element={<Minas />} />

          {/* LEYES (leyes del oro con su precio unitario) */}
          <Route path="/leyes" element={<Leyes />} />

          {/* PROVEEDORES */}
          <Route path="/proveedores" element={<Proveedores />} />
          <Route path="/proveedores/registrar" element={<RegistrarProveedor />} />
          <Route path="/proveedores/consultar/:id" element={<ConsultarProveedor />} />
          <Route path="/proveedores/editar/:id" element={<EditarProveedor />} />

          {/* PRODUCCIÓN */}
          <Route path="/produccion" element={<Produccion />} />
          <Route path="/produccion/consultar/:id" element={<ConsultarProduccion />} />
          <Route path="/produccion/editar/:id" element={<EditarProduccion />} />

          {/* EMPLEADOS */}
          <Route path="/empleados" element={<Empleados />} />
          <Route path="/empleados/registrar" element={<RegistrarEmpleado />} />
          <Route path="/empleados/consultar/:id" element={<ConsultarEmpleado />} />
          <Route path="/empleados/editar/:id" element={<EditarEmpleado />} />

          {/* VENTAS */}
          <Route path="/ventas" element={<Ventas />} />
          <Route path="/ventas/registrar" element={<RegistrarVenta />} />
          <Route path="/ventas/consultar/:id" element={<ConsultarVenta />} />
          <Route path="/ventas/editar/:id" element={<EditarVenta />} />

          {/* CLIENTES */}
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/clientes/registrar" element={<RegistrarCliente />} />
          <Route path="/clientes/consultar/:id" element={<ConsultarCliente />} />
          <Route path="/clientes/editar/:id" element={<EditarCliente />} />

          {/* PEDIDOS */}
          <Route path="/pedidos" element={<Pedidos />} />
          <Route path="/pedidos/registrar" element={<RegistrarPedido />} />
          <Route path="/pedidos/consultar/:id" element={<ConsultarPedido />} />
          <Route path="/pedidos/editar/:id" element={<EditarPedido />} />

          {/* ABONOS (pagos de los pedidos) */}
          <Route path="/abonos" element={<Abonos />} />
          <Route path="/abonos/registrar" element={<RegistrarAbono />} />
          <Route path="/abonos/consultar/:id" element={<ConsultarAbono />} />

          {/* INSUMOS UNIFICADOS */}
          <Route path="/insumos" element={<Insumos />} />
          <Route path="/insumos/registrar" element={<RegistrarInsumo />} />

          {/* INSUMOS DE ORO */}
          {/* El oro entra solo con las compras aprobadas: no se edita; la lista vive en /insumos. */}
          <Route path="/insumos-oro" element={<Navigate to="/insumos" replace />} />
          <Route path="/insumos-oro/consultar/:id" element={<ConsultarInsumoOro />} />
          <Route path="/insumos-oro/editar/:id" element={<Navigate to="/insumos" replace />} />

          {/* INSUMOS POLIMETÁLICOS */}
          {/* La lista y el registro viven en /insumos (pestaña de polimetálicos). */}
          <Route path="/insumos-polimetalicos" element={<Navigate to="/insumos?tipo=polimetalico" replace />} />
          <Route path="/insumos-polimetalicos/registrar" element={<Navigate to="/insumos/registrar?tipo=polimetalico" replace />} />
          <Route path="/insumos-polimetalicos/consultar/:id" element={<ConsultarInsumoPolimetalico />} />
          <Route path="/insumos-polimetalicos/editar/:id" element={<EditarInsumoPolimetalico />} />

        </Route>
      </Route>

      {/* INICIO DEL SITIO */}
      {/* Al abrir http://localhost, siempre se muestra primero el inicio de sesión. */}
      <Route path="/" element={<Login />} />

      {/* CUALQUIER RUTA QUE NO EXISTA */}
      <Route path="*" element={<Navigate to="/ingresar" replace />} />

    </Routes>
  )
}
