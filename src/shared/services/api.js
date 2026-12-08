// Cliente de la API del backend (GoldMetals).
// La URL base sale de VITE_API_URL (archivo .env de la web).
const BASE = String(import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '')

const K_TOKEN = 'gm-token'
const TIEMPO_MAXIMO_MS = 30000 // si el servidor no responde en 30 s, se corta y se avisa
const TIEMPO_ARCHIVO_MS = 120000 // subir o bajar un archivo (hasta 5 MB) puede tardar más
export const EVENTO_SESION_EXPIRADA = 'gm-sesion-expirada'

// El token vive donde vive la sesión: localStorage con "Recordarme", sessionStorage si no.
export const obtenerToken = () => localStorage.getItem(K_TOKEN) || sessionStorage.getItem(K_TOKEN)
export function guardarToken(token, recordar) {
  borrarToken()
  ;(recordar ? localStorage : sessionStorage).setItem(K_TOKEN, token)
}
/** Cambia el token de la sesión abierta sin cambiar dónde vive (con "Recordarme" o solo en esta pestaña). */
export function renovarToken(token) {
  guardarToken(token, localStorage.getItem(K_TOKEN) !== null)
}
export function borrarToken() {
  localStorage.removeItem(K_TOKEN)
  sessionStorage.removeItem(K_TOKEN)
  respuestasGet.clear() // al cerrar sesión no queda nada de la persona anterior
  ultimaPeticion.clear()
}

/** Error de la API con el formato { codigo, mensaje, detalles } del backend. */
export class ApiError extends Error {
  constructor(mensaje, { estado = 0, codigo = '', detalles = null } = {}) {
    super(mensaje)
    this.name = 'ApiError'
    this.estado = estado
    this.codigo = codigo
    this.detalles = detalles
  }
}

// opciones.archivo: el cuerpo es un archivo (Blob) y viaja tal cual (PDF); opciones.blob: la respuesta es un archivo.
async function pedirDirecto(metodo, ruta, cuerpo, { archivo = false, blob = false } = {}) {
  const headers = { Accept: blob ? 'application/pdf' : 'application/json' }
  if (cuerpo !== undefined) headers['Content-Type'] = archivo ? 'application/pdf' : 'application/json'
  const token = obtenerToken()
  if (token) headers.Authorization = `Bearer ${token}`

  // Sin límite de tiempo, un servidor que no responde deja la pantalla en "Cargando..." para siempre.
  // Los archivos pueden tardar más en subir o bajar.
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), archivo || blob ? TIEMPO_ARCHIVO_MS : TIEMPO_MAXIMO_MS)

  let respuesta
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo === undefined ? undefined : archivo ? cuerpo : JSON.stringify(cuerpo),
      signal: control.signal,
    })
  } catch (e) {
    clearTimeout(reloj)
    if (e && e.name === 'AbortError') {
      throw new ApiError('El servidor está tardando demasiado en responder. Intenta de nuevo en unos segundos.', { codigo: 'TIEMPO_AGOTADO' })
    }
    throw new ApiError('No se pudo conectar con el servidor. Revisa que el backend esté encendido.', { codigo: 'SIN_CONEXION' })
  }

  if (respuesta.status === 204) { clearTimeout(reloj); return null }
  const datos = blob && respuesta.ok ? await respuesta.blob() : await respuesta.json().catch(() => null)
  clearTimeout(reloj)

  if (!respuesta.ok) {
    const e = (datos && datos.error) || {}
    // Token vencido o usuario inactivado: se avisa para cerrar la sesión.
    if (respuesta.status === 401 && token) window.dispatchEvent(new CustomEvent(EVENTO_SESION_EXPIRADA))
    throw new ApiError(e.mensaje || 'Ocurrió un error inesperado', {
      estado: respuesta.status,
      codigo: e.codigo || '',
      detalles: e.detalles || null,
    })
  }
  return datos
}

// Si dos partes de la pantalla piden el MISMO GET a la vez (muy común al abrir una página, y en desarrollo con
// React StrictMode que monta los efectos dos veces), se hace una sola petición y las dos reciben la misma respuesta.
const enVuelo = new Map()

// Última respuesta buena de cada GET. Sirve para que una lista (usuarios, roles...) se dibuje AL INSTANTE al volver a
// abrirla, con lo que ya se había visto, mientras la petición real la actualiza por detrás (ver ultimaRespuesta).
// Al crear, editar o eliminar, la lista guardada se corrige AL MOMENTO con lo que respondió el servidor y se vuelve a leer
// por detrás (ver tras): así la lista nunca vuelve a salir vacía con "Cargando...". Se vacía solo al cerrar sesión,
// y vive solo en memoria.
const respuestasGet = new Map()
const ultimaPeticion = new Map() // clave -> número de la última petición lanzada (una respuesta vieja no pisa a una nueva)
const claveGet = (ruta) => `${obtenerToken() || ''}|${ruta}`

/** La última respuesta que ya llegó para este GET (o null si todavía no hay). */
export const ultimaRespuesta = (ruta) => respuestasGet.get(claveGet(ruta)) ?? null

/** Lanza un GET (sin reutilizar uno en vuelo), guarda su respuesta y lo registra para que otros lo compartan. */
function lanzarGet(ruta) {
  const clave = claveGet(ruta)
  const n = (ultimaPeticion.get(clave) || 0) + 1
  ultimaPeticion.set(clave, n)
  const p = pedirDirecto('GET', ruta)
    .then((datos) => {
      if (ultimaPeticion.get(clave) === n) respuestasGet.set(clave, datos)
      return datos
    })
    .finally(() => {
      if (enVuelo.get(clave) === p) enVuelo.delete(clave)
    })
  enVuelo.set(clave, p)
  return p
}

// Una "lista" es un GET de un solo tramo (/usuarios, /roles, /empleados...).
const esLista = (ruta) => /^\/[^/?]+(\?.*)?$/.test(ruta)
const rutaDeClave = (clave) => clave.slice(clave.indexOf('|') + 1)

/** Aplica a la lista guardada lo que acaba de pasar en el servidor (crear, editar, cambiar estado, eliminar). */
function parchar(lista, metodo, id, resto, datos) {
  if (metodo === 'POST' && !id && datos && typeof datos === 'object') return [...lista, datos]
  const idCampo = lista.length ? Object.keys(lista[0]).find((k) => k.startsWith('id_')) : null
  if (!idCampo || !id) return lista
  const mismo = (fila) => String(fila[idCampo]) === String(id)
  if (metodo === 'DELETE' && !resto) return lista.filter((f) => !mismo(f))
  if (metodo === 'PUT' && !resto && datos) return lista.map((f) => (mismo(f) ? { ...f, ...datos } : f))
  if (metodo === 'PATCH' && resto === 'estado' && datos) return lista.map((f) => (mismo(f) ? { ...f, estado: datos.estado } : f))
  return lista
}

// Qué listas cambian cuando se guarda algo en cada módulo (para releer SOLO esas: releerlas todas saturaba la base en cada guardado).
const RELACIONADAS = {
  roles: ['/roles', '/usuarios'], // el rol de cada usuario y cuántos usuarios tiene cada rol
  usuarios: ['/usuarios', '/roles'],
  empleados: ['/empleados', '/usuarios', '/roles'], // un empleado con acceso crea o cambia su usuario
  proveedores: ['/proveedores', '/compras'], // las compras muestran el nombre del proveedor
  // Minas y acopios: los formularios de compras, pedidos, ventas e insumos los leen de los catálogos, y esas listas muestran sus nombres.
  minas: ['/minas', '/catalogos/minas', '/catalogos/acopios', '/compras', '/pedidos', '/ventas', '/inventario'],
  leyes: ['/leyes', '/catalogos/leyes', '/compras'], // el detalle de la compra lee las leyes y las compras muestran su nombre
  catalogos: ['/minas', '/catalogos/minas', '/catalogos/acopios', '/leyes', '/catalogos/leyes'], // una mina o acopio agregado desde un formulario también aparece en el módulo
  clientes: ['/clientes'],
  compras: ['/compras', '/inventario'], // aprobar o anular una compra mueve el inventario
  ventas: ['/ventas', '/inventario'], // registrar o anular una venta mueve el inventario (sale el oro)
  pedidos: ['/pedidos', '/produccion', '/abonos', '/abonos/pendientes'], // registrar un pedido crea sus órdenes de producción y su abono inicial; anularlo anula las órdenes
  abonos: ['/abonos', '/abonos/pendientes', '/pedidos'], // un abono cambia lo pagado del pedido (y si se puede vender)
  produccion: ['/produccion', '/pedidos', '/inventario'], // finalizar una orden mete el producto al inventario y puede dejar el pedido LISTO
}
const LISTA_DE_DOCUMENTOS = { proveedor: '/proveedores', cliente: '/clientes', compra: '/compras', pedido: '/pedidos', abono: '/abonos' }

/** Las listas que cambian después de esta petición. */
export function listasAfectadas(ruta) {
  const [camino, consulta = ''] = ruta.split('?')
  const [base] = camino.split('/').filter(Boolean)
  if (base === 'documentos') {
    const dueno = Object.keys(LISTA_DE_DOCUMENTOS).find((d) => consulta.startsWith(`${d}=`))
    if (dueno === 'abono') return ['/abonos', '/pedidos'] // el pedido también muestra el comprobante de sus abonos
    return dueno ? [LISTA_DE_DOCUMENTOS[dueno]] : Object.values(LISTA_DE_DOCUMENTOS) // al quitar un documento no se sabe de quién era
  }
  return RELACIONADAS[base] || [`/${base}`]
}

/** Vuelve a leer por detrás esas listas (solo las que ya estaban cargadas). */
export function refrescarListas(...rutas) {
  for (const r of rutas) {
    if (respuestasGet.has(claveGet(r))) lanzarGet(r).catch(() => {})
  }
}

/** Después de un cambio: corrige la lista guardada al instante y relee por detrás las listas que cambian. */
function tras(metodo, ruta, datos) {
  const [base, id, resto] = ruta.split('?')[0].split('/').filter(Boolean)
  const claveLista = claveGet(`/${base}`)
  const lista = respuestasGet.get(claveLista)
  if (Array.isArray(lista)) {
    try {
      respuestasGet.set(claveLista, parchar(lista, metodo, id, resto, datos))
    } catch {
      // si algo raro llega, la relectura de abajo la deja bien
    }
  }
  const prefijo = `${obtenerToken() || ''}|`
  for (const clave of [...respuestasGet.keys()]) {
    if (!clave.startsWith(prefijo)) continue
    const r = rutaDeClave(clave)
    if (r.startsWith('/catalogos/')) continue // los catálogos (acopios, tipos...) no cambian con estos movimientos
    if (!esLista(r)) respuestasGet.delete(clave) // los detalles sueltos (/empleados/12) ya no sirven
  }
  // Las listas se conservan (se ven al instante) y las que cambiaron se actualizan por detrás.
  refrescarListas(...listasAfectadas(ruta))
}

function pedir(metodo, ruta, cuerpo) {
  if (metodo !== 'GET') return pedirDirecto(metodo, ruta, cuerpo).then((datos) => {
    tras(metodo, ruta, datos)
    return datos
  })
  const clave = claveGet(ruta)
  if (!enVuelo.has(clave)) lanzarGet(ruta)
  return enVuelo.get(clave)
}

/** Sube un PDF (el cuerpo es el archivo tal cual). Con refrescar:false no relee las listas (para subir varios y refrescar una vez). */
export async function subirArchivo(ruta, archivo, { refrescar = true } = {}) {
  const datos = await pedirDirecto('POST', ruta, archivo, { archivo: true })
  if (refrescar) refrescarListas(...listasAfectadas(ruta))
  return datos
}

/** Baja un archivo como Blob (para verlo o descargarlo). */
export const bajarArchivo = (ruta) => pedirDirecto('GET', ruta, undefined, { blob: true })

export const api = {
  get: (ruta) => pedir('GET', ruta),
  post: (ruta, cuerpo) => pedir('POST', ruta, cuerpo ?? {}),
  put: (ruta, cuerpo) => pedir('PUT', ruta, cuerpo ?? {}),
  patch: (ruta, cuerpo) => pedir('PATCH', ruta, cuerpo ?? {}),
  delete: (ruta) => pedir('DELETE', ruta),
}

/**
 * Convierte una llamada a la API en { ok:true, datos } o { ok:false, error, campo, estado }.
 * Así las pantallas muestran el mensaje sin tener que usar try/catch.
 */
export async function intentar(promesa) {
  try {
    return { ok: true, datos: await promesa }
  } catch (e) {
    if (!(e instanceof ApiError)) throw e
    const detalle = Array.isArray(e.detalles) ? e.detalles[0] : null
    return { ok: false, error: (detalle && detalle.mensaje) || e.message, campo: detalle ? detalle.campo : undefined, estado: e.estado, codigo: e.codigo }
  }
}
