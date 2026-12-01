import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { tituloDeRuta } from './Migas.jsx'

// El título de la pestaña se actualiza en TODAS las pantallas (incluido Login).
export default function TituloPestana() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = tituloDeRuta(pathname)
  }, [pathname])
  return null
}
