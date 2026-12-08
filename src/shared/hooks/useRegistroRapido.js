import { useEffect, useState } from 'react'
import { ultimaRespuesta } from '@/shared/services/api.js'
import { useRefrescoEnVivo } from '@/shared/hooks/useRefrescoEnVivo.js'

/** El registro tal como ya llegó en la última lista de ese módulo (o undefined si todavía no se ha cargado). */
export function registroEnCache(ruta, idCampo, id) {
  const lista = ultimaRespuesta(ruta)
  return Array.isArray(lista) ? lista.find((r) => String(r[idCampo]) === String(id)) : undefined
}

/**
 * Para las pantallas de Consultar y Editar: si la lista del módulo ya se cargó (y siempre se carga antes, porque
 * desde ahí se llega), el registro se muestra AL INSTANTE con lo que ya se tiene, sin esperar otro viaje al servidor.
 * Por detrás se pide el registro a la API para comprobar que sigue existiendo y, en Consultar, mostrar lo más reciente.
 *
 *  - ruta: la misma de la lista (ej. "/usuarios"); idCampo: su columna id (ej. "id_usuario"); obtener(id): llamada a la API.
 *  - refrescar: true (Consultar) reemplaza lo mostrado por lo que traiga el servidor;
 *    false (Editar) NO lo reemplaza, para no pisar lo que la persona ya esté escribiendo en el formulario.
 *
 *  - enVivo: (solo con refrescar:true) mientras el registro tenga `correo_pendiente`, lo vuelve a pedir cada pocos segundos y al volver
 *    a la pestaña, para que se vea al instante cuando la persona confirma su correo desde otro lado.
 *
 * Devuelve el registro: undefined = cargando, null = no existe.
 */
export function useRegistroRapido({ ruta, idCampo, id, obtener, refrescar = true, enVivo = false }) {
  const [registro, setRegistro] = useState(() => registroEnCache(ruta, idCampo, id))

  useEffect(() => {
    let activo = true
    const previo = registroEnCache(ruta, idCampo, id)
    setRegistro(previo)
    obtener(id).then((r) => {
      if (!activo) return
      if (r.ok) setRegistro((actual) => (actual === undefined || refrescar ? r.datos : actual))
      // Si ya se estaba mostrando algo y el fallo no es "no existe" (p. ej. sin internet), se conserva lo que hay.
      else if (r.estado === 404 || previo === undefined) setRegistro(null)
    })
    return () => {
      activo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // Relee solo este registro (no pisa nada si falla). Sin enVivo no hace nada.
  const releer = async () => {
    if (!enVivo || !refrescar) return
    const r = await obtener(id)
    if (r.ok) setRegistro(r.datos)
  }
  useRefrescoEnVivo(releer, { activo: enVivo && refrescar && Boolean(registro && registro.correo_pendiente) })

  return registro
}
