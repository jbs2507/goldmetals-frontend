// Documentos (PDF) de proveedores y clientes, guardados en la base de datos a través de la API.
// Un documento llega así: { id_documento, tipo ("RUT"...), tipo_nombre, nombre_archivo, fecha_carga }.
// Los listados de proveedores y clientes ya traen `documentos` en cada fila.
import { api, bajarArchivo, intentar, listasAfectadas, refrescarListas, subirArchivo } from '@/shared/services/api.js'

/** El documento vigente de un tipo dentro de un registro (o null). */
export const documentoDe = (registro, tipo) => ((registro && registro.documentos) || []).find((d) => d.tipo === tipo) || null

/**
 * Documentos que ya se cargaron en compras del mismo proveedor (dueno "compra") o ventas del mismo cliente (dueno "venta"),
 * el último de cada tipo: [{ id_documento, tipo, nombre_archivo, fecha_carga }]. Sirven para traerlos en vez de volver a cargarlos.
 */
export const reutilizablesDe = (dueno, idContraparte) => intentar(api.get(`/documentos/reutilizables?dueno=${dueno}&contraparte=${idContraparte}`))

export const listarDocumentos = (dueno, id) => intentar(api.get(`/documentos?${dueno}=${id}`))
export const eliminarDocumento = (id) => intentar(api.delete(`/documentos/${id}`))

/** El archivo como Blob. Con descargar:true el servidor además exige el permiso "descargar". */
export const bajarDocumento = (id, { descargar = false } = {}) => bajarArchivo(`/documentos/${id}/archivo${descargar ? '?descargar=1' : ''}`)

/**
 * Sube los documentos elegidos de un registro ya guardado.
 *   dueno: "proveedor" | "cliente" | "compra" | "venta"; archivos: [{ tipo: "RUT", archivo: File }]
 *   Una entrada { tipo, desde: id_documento } no sube nada: trae una copia del documento de una compra/venta anterior del mismo proveedor/cliente.
 * Devuelve [{ tipo, error }] con los que no se pudieron subir (lista vacía = todo bien).
 */
export async function subirDocumentos(dueno, id, archivos = []) {
  // Todos los archivos suben a la vez (antes uno tras otro: con 3 documentos se sumaban los tiempos de los 3).
  const resultados = await Promise.all(
    archivos.map(({ tipo, archivo, desde }) =>
      (desde
        ? intentar(api.post('/documentos/copiar', { desde, dueno, id }))
        : intentar(subirArchivo(`/documentos?${dueno}=${id}&tipo=${tipo}&nombre=${encodeURIComponent(archivo.name || 'documento.pdf')}`, archivo, { refrescar: false }))
      ).then((r) => ({ tipo, r })),
    ),
  )
  const fallidos = resultados.filter(({ r }) => !r.ok).map(({ tipo, r }) => ({ tipo, error: r.error }))
  if (resultados.some(({ r }) => r.ok)) refrescarListas(...listasAfectadas(`/documentos?${dueno}=${id}`)) // una sola vez, no por archivo
  return fallidos
}

/** Aviso para cuando el registro se guardó pero algún documento no se pudo subir. */
export const avisoDocumentosFallidos = (fallidos, nombres = {}) =>
  `El registro se guardó, pero estos documentos no se pudieron subir:\n${fallidos
    .map((f) => `• ${nombres[f.tipo] || f.tipo}: ${f.error}`)
    .join('\n')}\n\nPuedes volver a cargarlos desde Editar.`
