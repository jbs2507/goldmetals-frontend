// Leyes del oro (24k, 22k, 18k...) con su precio unitario, conectadas a la API del backend. Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Una ley llega así:  { id_ley, nombre, precio_unitario (por gramo, en COP), estado }
// Lo que se cree o cambie aquí se ve en el detalle del formulario de Compras (solo salen las ACTIVAS): al elegir una ley, el precio unitario sale solo.
import { api, intentar } from '@/shared/services/api.js'

export const listarLeyes = () => intentar(api.get('/leyes'))
export const crearLey = (datos) => intentar(api.post('/leyes', datos))
export const actualizarLey = (id, cambios) => intentar(api.put(`/leyes/${id}`, cambios))
/** Sin estado, el backend alterna ACTIVO/INACTIVO. */
export const cambiarEstadoLey = (id, estado) => intentar(api.patch(`/leyes/${id}/estado`, estado ? { estado } : {}))
export const eliminarLey = (id) => intentar(api.delete(`/leyes/${id}`))

/** Precio del oro en vivo (API de oro × TRM): { precio_24k_gramo, oro_usd_onza, trm, actualizado, leyes: [{ id_ley, nombre, quilates, precio_mercado }] }. */
export const consultarMercadoLeyes = () => intentar(api.get('/leyes/mercado'))
/** Pone en cada ley con quilates (24k, 22k...) el precio del mercado de hoy. */
export const actualizarPreciosConMercado = () => intentar(api.post('/leyes/actualizar-precios', {}))

/** Quilates que dice el nombre de una ley ("18k" → 18); null si no los dice. */
export const quilatesDeLey = (nombre) => {
  const m = /^\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:k|kt|kl|quilates?)\s*$/i.exec(String(nombre || ''))
  const q = m ? Number(m[1].replace(',', '.')) : null
  return q > 0 && q <= 24 ? q : null
}
/** Precio por gramo (COP) de una ley según el gramo 24k del mercado; null si no se puede calcular. */
export const precioMercadoDeLey = (nombre, gramo24) => {
  const q = quilatesDeLey(nombre)
  return q && gramo24 > 0 ? Math.round((gramo24 * q) / 24) : null
}

/** Agregar una ley desde el detalle de la compra (exige poder crear compras). */
export const crearLeyDesdeCompra = (datos) => intentar(api.post('/catalogos/leyes', datos))
