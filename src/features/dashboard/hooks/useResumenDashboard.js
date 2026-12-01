import { useCallback, useEffect, useState } from 'react'
import { ultimaRespuesta } from '@/shared/services/api.js'
import { obtenerResumen } from '@/features/dashboard/services/dashboard.js'

/**
 * Resumen del Dashboard leído de la API. Si ya se había cargado antes se muestra al instante y se actualiza por detrás.
 * Con habilitado=false (el rol no ve estadísticas) no pide nada a la API.
 * Devuelve { resumen, cargando, error, recargar }: resumen es null mientras no haya datos.
 */
export function useResumenDashboard(habilitado = true) {
  const [resumen, setResumen] = useState(() => (habilitado ? ultimaRespuesta('/dashboard/resumen') : null))
  const [cargando, setCargando] = useState(habilitado && !resumen)
  const [error, setError] = useState('')

  const recargar = useCallback(async () => {
    if (!habilitado) return
    const r = await obtenerResumen()
    if (r.ok) {
      setResumen(r.datos)
      setError('')
    } else {
      setError(r.error)
    }
    setCargando(false)
  }, [habilitado])

  useEffect(() => {
    recargar()
  }, [recargar])

  return { resumen, cargando, error, recargar }
}
