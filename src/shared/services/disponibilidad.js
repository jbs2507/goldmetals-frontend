// Pregunta al servidor si un dato (documento, correo, nombre...) ya está tomado por otro registro, sin guardar nada.
// Devuelve { campo: mensaje } con lo que ya existe; si no se pudo consultar, devuelve {} (al guardar el servidor lo vuelve a revisar).
import { api, intentar } from '@/shared/services/api.js'

export async function consultarDisponibilidad(ruta, parametros = {}) {
  const consulta = new URLSearchParams()
  for (const [k, v] of Object.entries(parametros)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') consulta.set(k, String(v).trim())
  }
  const r = await intentar(api.get(`${ruta}/disponibilidad?${consulta.toString()}`))
  return r.ok && r.datos && r.datos.errores ? r.datos.errores : {}
}
