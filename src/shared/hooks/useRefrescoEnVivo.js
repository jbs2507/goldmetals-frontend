import { useEffect, useRef } from 'react'

/**
 * Mantiene una lista al día cuando algo cambia FUERA de esta pantalla (ej. un empleado escribe su código de confirmación
 * en otra pestaña o en otro dispositivo, y aquí debe pasar de «Correo sin confirmar» a confirmado sin recargar la web).
 *
 *  - Siempre: al volver a esta pestaña (o enfocar la ventana) relee la lista.
 *  - Mientras `activo` sea true (hay algo pendiente de cambiar): la relee cada `cadaMs` ms, solo si la pestaña está visible.
 *    Cuando ya no queda nada pendiente, `activo` pasa a false y deja de consultar (no se gasta la base en vano).
 *
 * `recargar` es la función que vuelve a leer la lista (la misma de la pantalla).
 */
export function useRefrescoEnVivo(recargar, { activo = false, cadaMs = 4000 } = {}) {
  const ultima = useRef(recargar)
  ultima.current = recargar

  // Al volver a la pestaña o a la ventana.
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible') ultima.current()
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('focus', alVolver)
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('focus', alVolver)
    }
  }, [])

  // Mientras haya algo pendiente.
  useEffect(() => {
    if (!activo) return undefined
    let leyendo = false
    const id = setInterval(async () => {
      if (leyendo || document.visibilityState !== 'visible') return // no se amontonan lecturas
      leyendo = true
      try {
        await ultima.current()
      } finally {
        leyendo = false
      }
    }, cadaMs)
    return () => clearInterval(id)
  }, [activo, cadaMs])
}
