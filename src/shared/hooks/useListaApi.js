import { useCallback, useEffect, useState } from 'react'
import { api, intentar, ultimaRespuesta } from '@/shared/services/api.js'

/**
 * Lista de un módulo leída de la API (ej. "/clientes"). Si ya se había cargado (por la precarga al iniciar sesión o por
 * haber abierto antes el módulo) se muestra AL INSTANTE y se actualiza por detrás; si no, `cargando` es true un momento.
 * Se usa en las listas de cada módulo y en los selectores de otros formularios (cliente en un pedido, proveedor en una compra...).
 */
export function useListaApi(ruta) {
  const previos = ultimaRespuesta(ruta)
  const [lista, setLista] = useState(previos || [])
  const [cargando, setCargando] = useState(!previos)
  const [error, setError] = useState('')

  const recargar = useCallback(async () => {
    const r = await intentar(api.get(ruta))
    if (r.ok) {
      setLista(r.datos)
      setError('')
    } else {
      setError(r.error)
    }
    setCargando(false)
  }, [ruta])

  useEffect(() => {
    recargar()
  }, [recargar])

  return { lista, cargando, error, recargar }
}
