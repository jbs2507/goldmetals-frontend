import { useEffect, useRef, useState } from 'react'

// Mide el espacio disponible para que la gráfica ocupe exactamente su tarjeta
// (así no hace falta hacer scroll para verla completa).
export function useTamano(inicial = { w: 620, h: 200 }) {
  const ref = useRef(null)
  const [tam, setTam] = useState(inicial)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => {
      const w = Math.round(el.clientWidth)
      const h = Math.round(el.clientHeight)
      if (w > 0 && h > 0) setTam((t) => (t.w === w && t.h === h ? t : { w, h }))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return [ref, tam]
}
