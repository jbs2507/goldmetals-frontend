// Departamentos y municipios de Colombia (DIVIPOLA del DANE, vía el backend). Se piden una vez y se guardan mientras la página esté abierta.
// Los departamentos siempre llegan (el backend tiene respaldo); los municipios pueden venir vacíos si la fuente no responde:
// en ese caso los formularios dejan escribir el municipio a mano.
import { api, intentar } from '@/shared/services/api.js'

let departamentosGuardados = null
const municipiosGuardados = new Map()

/** { departamentos: [{ codigo, nombre }], municipios_disponibles } */
export function cargarDepartamentos() {
  if (!departamentosGuardados) {
    departamentosGuardados = intentar(api.get('/catalogos/departamentos')).then((r) => {
      if (r.ok) return r.datos
      departamentosGuardados = null // se reintenta la próxima vez
      return { departamentos: [], municipios_disponibles: false }
    })
  }
  return departamentosGuardados
}

/** Lista de nombres de municipios del departamento (por nombre o código); [] si no se pudo traer. */
export function cargarMunicipios(departamento) {
  const clave = String(departamento || '').trim()
  if (!clave) return Promise.resolve([])
  if (!municipiosGuardados.has(clave)) {
    municipiosGuardados.set(
      clave,
      intentar(api.get(`/catalogos/municipios?departamento=${encodeURIComponent(clave)}`)).then((r) => {
        if (r.ok && r.datos.municipios.length > 0) return r.datos.municipios
        municipiosGuardados.delete(clave) // sin datos: se reintenta la próxima vez
        return []
      })
    )
  }
  return municipiosGuardados.get(clave)
}
