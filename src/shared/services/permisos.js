// Roles, permisos y privilegios, conectados a la API del backend (Supabase).
// Los permisos del usuario en sesión llegan del backend al iniciar sesión (y se refrescan al abrir la app).
import { api, intentar } from '@/shared/services/api.js'
import { usuarioActual } from '@/shared/services/auth.js'

// ─────────────────────────────────────────────────────────────
// CATÁLOGO
// ─────────────────────────────────────────────────────────────

// Privilegios: qué puede HACER el rol dentro de cada módulo.
export const ACCIONES = [
  { id: 'ver', etiqueta: 'Ver', ayuda: 'Entrar y consultar la información general' },
  { id: 'crear', etiqueta: 'Registrar', ayuda: 'Crear nuevos registros' },
  { id: 'editar', etiqueta: 'Editar', ayuda: 'Modificar registros existentes' },
  { id: 'eliminar', etiqueta: 'Eliminar / Anular', ayuda: 'Eliminar o anular registros' },
  { id: 'descargar', etiqueta: 'Descargar', ayuda: 'Descargar documentos y listados' },
]

// Módulos del sistema (el id coincide con el primer tramo de la ruta).
export const MODULOS = [
  // Mismo orden que el alcance de la ficha del proyecto.
  // El Dashboard solo tiene "Ver": sin él, el rol entra a una pantalla de bienvenida.
  { id: 'dashboard', nombre: 'Dashboard', grupo: 'Principal', soloVer: true },
  { id: 'roles', nombre: 'Roles', grupo: 'Configuración' },
  { id: 'usuarios', nombre: 'Usuarios', grupo: 'Configuración' },
  { id: 'insumos', nombre: 'Insumos', grupo: 'Compras' },
  { id: 'minas', nombre: 'Minas y acopios', grupo: 'Compras' },
  { id: 'leyes', nombre: 'Leyes', grupo: 'Compras' },
  { id: 'proveedores', nombre: 'Proveedores', grupo: 'Compras' },
  { id: 'compras', nombre: 'Compras', grupo: 'Compras' },
  { id: 'empleados', nombre: 'Empleados', grupo: 'Producción' },
  { id: 'produccion', nombre: 'Producción', grupo: 'Producción' },
  { id: 'clientes', nombre: 'Clientes', grupo: 'Ventas' },
  { id: 'pedidos', nombre: 'Pedidos', grupo: 'Ventas' },
  { id: 'abonos', nombre: 'Abonos', grupo: 'Ventas' },
  { id: 'ventas', nombre: 'Ventas', grupo: 'Ventas' },
]

// Información sensible: qué puede VER el rol además de la información general.
export const DATOS_SENSIBLES = [
  { id: 'precios', etiqueta: 'Precios y valores', ayuda: 'Precios, totales, pagos, saldos y regalías' },
  { id: 'cantidades', etiqueta: 'Cantidades', ayuda: 'Pesos, stock, cantidades y leyes' },
  { id: 'estadisticas', etiqueta: 'Estadísticas', ayuda: 'KPIs, gráficas y resúmenes del Dashboard y de los módulos' },
]

export const clavePermiso = (modulo, accion) => `${modulo}.${accion}`
export const claveDato = (dato) => `datos.${dato}`

// Privilegios que aplican a un módulo (el Dashboard solo tiene "Ver").
export const accionesDeModulo = (m) => (m.soloVer ? ACCIONES.filter((a) => a.id === 'ver') : ACCIONES)

// ─────────────────────────────────────────────────────────────
// ROLES (API). Todas devuelven { ok, datos } o { ok:false, error }.
// Un rol llega así: { id_rol, nombre, descripcion, sistema, estado, permisos: ['compras.ver', ...], cantidad_usuarios }
// ─────────────────────────────────────────────────────────────

export const listarRoles = () => intentar(api.get('/roles'))
export const obtenerRol = (id) => intentar(api.get(`/roles/${id}`))
export const crearRol = (datos) => intentar(api.post('/roles', datos))
export const actualizarRol = (id, datos) => intentar(api.put(`/roles/${id}`, datos))
/** Activa o inactiva un rol (alterna). Devuelve { ok, datos: { id_rol, estado } }. */
export const cambiarEstadoRol = (id) => intentar(api.patch(`/roles/${id}/estado`))
export const eliminarRolGuardado = (id) => intentar(api.delete(`/roles/${id}`))

// ─────────────────────────────────────────────────────────────
// CONSULTA DE PERMISOS DEL USUARIO EN SESIÓN
// ─────────────────────────────────────────────────────────────

// Los permisos vienen del backend con el usuario en sesión (un rol inactivo no otorga ninguno).
// Se arma un Set una sola vez por usuario (cada <Permiso> de cada fila pregunta por un permiso: con un Set es instantáneo).
let usuarioDelSet = null
let permisosSet = new Set()
const permisosDelUsuario = () => {
  const usuario = usuarioActual()
  if (usuario !== usuarioDelSet) {
    usuarioDelSet = usuario
    permisosSet = new Set(usuario?.permisos || [])
  }
  return permisosSet
}

export const puede = (modulo, accion) => permisosDelUsuario().has(clavePermiso(modulo, accion))
// Precios, cantidades y estadísticas ya no se restringen por rol: todos los roles que pueden ver
// un módulo ven su información completa. (Se conserva la función para no tocar las pantallas.)
// eslint-disable-next-line no-unused-vars
export const puedeVerDato = (dato) => true

// Versión estricta: SÍ consulta si el rol tiene el dato sensible ("datos.precios"...). La usa el Dashboard para no mostrar
// tarjetas a quien no tiene permiso (en vez de dibujarlas en cero).
export const tieneDato = (dato) => permisosDelUsuario().has(claveDato(dato))

// Qué módulo y acción corresponde a una ruta: /compras/editar/3 -> compras + editar.
export function moduloDeRuta(pathname) {
  const [primero, segundo] = pathname.split('/').filter(Boolean)
  if (!primero) return { modulo: null, accion: 'ver' }
  const modulo = primero.startsWith('insumos') ? 'insumos' : primero
  const accion = segundo === 'registrar' ? 'crear' : segundo === 'editar' ? 'editar' : 'ver'
  return { modulo: MODULOS.some((m) => m.id === modulo) ? modulo : null, accion }
}
