import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { obtenerIniciales } from '@/shared/services/auth.js'
import { useAuth } from '@/shared/hooks/useAuth.js'

import Permiso from '@/shared/components/Permiso.jsx'
import { puede, tieneDato } from '@/shared/services/permisos.js'
import { useResumenDashboard } from '@/features/dashboard/hooks/useResumenDashboard.js'

import {
  KpiRow,
  ChartCard,
  DistCard,
  OrdersCard,
  GoldOrdersCard,
  PricesCard
} from '@/features/dashboard/components/Cards.jsx'

// Qué puede ver el rol en el Dashboard. Cada bloque exige el permiso de su módulo ("ver") y, para los números,
// el dato sensible "Estadísticas"; los precios del día exigen "Precios y valores". Lo que no tenga permiso NO se dibuja.
function queVe() {
  const estadisticas = tieneDato('estadisticas')
  const ventas = estadisticas && puede('ventas', 'ver')
  const compras = estadisticas && puede('compras', 'ver')
  const stock = estadisticas && puede('insumos', 'ver')
  const pedidos = estadisticas && puede('pedidos', 'ver')
  return {
    precios: tieneDato('precios'),
    estadisticas,
    ventas,
    compras,
    stock,
    pedidos,
    // ¿hay algo que pida datos a la API?
    resumen: ventas || compras || stock || pedidos,
  }
}

// Cuerpo del Dashboard: pide el resumen a la API solo si el rol tiene algo que ver ahí.
function CuerpoDashboard({ ve }) {
  const { resumen, error } = useResumenDashboard(ve.resumen)
  const verKpis = ve.ventas || ve.compras || ve.stock
  const verGrafica = ve.ventas || ve.compras

  return (
    <div className="body dash-body">

      {/* 1. LO MÁS IMPORTANTE: PRECIO DEL ORO Y DEL DÓLAR */}
      {ve.precios && <PricesCard />}

      {error && <div className="wn">⚠ No se pudo cargar el resumen: {error}</div>}

      {/* 2. INDICADORES */}
      {verKpis && <KpiRow resumen={resumen} ver={{ ventas: ve.ventas, compras: ve.compras, stock: ve.stock }} />}

      {/* 3. GRÁFICAS */}
      {verGrafica && (
        <div className="gr r1">
          <ChartCard resumen={resumen} ver={{ ventas: ve.ventas, compras: ve.compras }} />
          {ve.ventas && <DistCard resumen={resumen} />}
        </div>
      )}

      {/* 4. PEDIDOS vigentes (polimetálicos y lingotes de oro) */}
      {ve.pedidos && (
        <div className="gr r2">
          <OrdersCard resumen={resumen} />
          <GoldOrdersCard resumen={resumen} />
        </div>
      )}

    </div>
  )
}

export default function Dashboard({ theme, onToggleTheme }) {

  const navigate = useNavigate()

  // =========================================
  // MENÚ DEL USUARIO
  // =========================================

  const [menuUsuario, setMenuUsuario] = useState(false)

  // =========================================
  // MENÚ DE NOTIFICACIONES
  // =========================================

  const [menuNotificaciones, setMenuNotificaciones] = useState(false)

  // =========================================
  // SALUDO SEGÚN LA HORA
  // =========================================

  const hora = new Date().getHours()

  let saludo = ''

  if (hora >= 5 && hora < 12) {
    saludo = 'Buenos días'
  } else if (hora >= 12 && hora < 19) {
    saludo = 'Buenas tardes'
  } else {
    saludo = 'Buenas noches'
  }

  // =========================================
  // NOMBRE DEL USUARIO
  // =========================================

  const { usuario: usuarioActivo, cerrarSesion: cerrarSesionAuth } = useAuth()
  const nombreCompleto = usuarioActivo?.nombre_completo || 'Usuario'
  const nombre = nombreCompleto.split(' ')[0]
  const iniciales = obtenerIniciales(nombreCompleto)

  // =========================================
  // IR AL PERFIL
  // =========================================

  function irPerfil() {
    setMenuUsuario(false)
    navigate('/perfil')
  }

  // =========================================
  // IR A CONFIGURACIÓN
  // =========================================

  function irConfiguracion() {
    setMenuUsuario(false)
    navigate('/configuracion')
  }

  // =========================================
  // CERRAR SESIÓN
  // =========================================

  function cerrarSesion() {
    cerrarSesionAuth()
    navigate('/ingresar', { replace: true })
  }

  // Pantalla que ve el rol sin acceso al resumen del Dashboard.
  const bienvenida = (
          <div className="body">
            <div className="dash-restringido">
              <h2>Bienvenido al sistema</h2>
              <p>
                Tu rol{usuarioActivo?.rol ? ` (${usuarioActivo.rol})` : ''} permite consultar la información
                general desde el menú lateral. Lo demás del Dashboard se muestra según los permisos que
                te haya dado el administrador.
              </p>
            </div>
          </div>
  )

  return (

    <div className="dash">

      {/* =========================================
          ENCABEZADO
      ========================================= */}

      <div className="hero">

        <div className="bar">

          {/* =====================================
              SALUDO
          ===================================== */}

          <div>

            <h1>
              {saludo}, {nombre}
            </h1>

            <p>
              Aquí tienes el resumen de tu operación.
            </p>

          </div>

          {/* =====================================
              BUSCADOR
          ===================================== */}

          <div className="s">
            Buscar…
          </div>


          {/* =====================================
              ACCIONES
          ===================================== */}

          <div
            style={{
              display: 'flex',
              gap: 12,
              alignItems: 'center'
            }}
          >

            {/* MODO OSCURO */}

            <button
              className="tg"
              onClick={onToggleTheme}
            >
              {theme === 'light'
                ? 'Modo oscuro'
                : 'Modo claro'
              }
            </button>


            {/* =================================
                NOTIFICACIONES
            ================================= */}

            <div className="notification-container">

              <button
                className="notification-btn"
                type="button"
                onClick={() =>
                  setMenuNotificaciones(!menuNotificaciones)
                }
                aria-label="Notificaciones"
              >

                <span className="notification-icon">
                  🔔
                </span>

              </button>


              {/* MENÚ DE NOTIFICACIONES */}

              {menuNotificaciones && (

                <div className="notification-dropdown">

                  <div className="notification-header">

                    <strong>
                      Notificaciones
                    </strong>

                    <span>
                      0
                    </span>

                  </div>


                  <div className="notification-divider"></div>


                  <div className="notification-empty">

                    <div className="notification-empty-icon">
                      🔔
                    </div>

                    <strong>
                      No tienes notificaciones
                    </strong>

                    <p>
                      Aquí aparecerán las novedades
                      de tu operación.
                    </p>

                  </div>

                </div>

              )}

            </div>


            {/* =================================
                PERFIL DEL USUARIO
            ================================= */}

            <div className="user-menu-container">

              <button
                className="av"
                type="button"
                onClick={() =>
                  setMenuUsuario(!menuUsuario)
                }
              >
                {iniciales}
              </button>


              {/* MENÚ DEL USUARIO */}

              {menuUsuario && (

                <div className="user-dropdown">

                  {/* INFORMACIÓN DEL USUARIO */}

                  <div className="user-dropdown-header">

                    <div className="user-avatar">
                      {iniciales}
                    </div>

                    <div>

                      <strong>
                        {nombre}
                      </strong>

                      <span>
                        {usuarioActivo?.correo || 'Usuario'}
                      </span>

                    </div>

                  </div>


                  <div className="dropdown-divider"></div>


                  {/* MI PERFIL */}

                  <button
                    className="dropdown-item"
                    type="button"
                    onClick={irPerfil}
                  >
                    <span>
                      Mi perfil
                    </span>

                  </button>


                  {/* CONFIGURACIÓN */}

                  <button
                    className="dropdown-item"
                    type="button"
                    onClick={irConfiguracion}
                  >
                    <span>
                      Configuración
                    </span>

                  </button>


                  <div className="dropdown-divider"></div>


                  {/* CERRAR SESIÓN */}

                  <button
                    className="dropdown-item logout"
                    type="button"
                    onClick={cerrarSesion}
                  >
                    <span>
                      Cerrar sesión
                    </span>

                  </button>

                </div>

              )}

            </div>

          </div>

        </div>

      </div>


      {/* =========================================
          CONTENIDO DEL DASHBOARD
      ========================================= */}

      <Permiso modulo="dashboard" accion="ver" alternativa={bienvenida}>
        {(() => {
          const ve = queVe()
          // Si el rol no tiene nada que ver aquí, ve la pantalla de bienvenida (no un tablero vacío o en cero).
          return ve.precios || ve.resumen ? <CuerpoDashboard ve={ve} /> : bienvenida
        })()}
      </Permiso>

    </div>

  )
}
