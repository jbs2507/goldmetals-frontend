import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import Sidebar from './Sidebar.jsx'
import Migas from './Migas.jsx'
import Icono from './Iconos.jsx'
const logoDark = '/logo-dark.png'
const logoGold = '/logo-gold.png'


// Estructura única de la aplicación: el menú lateral se monta UNA sola vez
// y queda fijo en todos los módulos. Solo cambia el contenido de la derecha.
export default function LayoutApp() {
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  const [menuAbierto, setMenuAbierto] = useState(false)

  // Pantalla ancha: el menú lateral se puede cerrar (quedan solo los iconos) y volver a abrir.
  // Solo cambia cuando la persona lo decide: no se cierra al entrar a un módulo, y se recuerda su elección al recargar.
  const [menuCerrado, setMenuCerrado] = useState(() => {
    try {
      return localStorage.getItem('gm-menu-cerrado') === '1'
    } catch {
      return false
    }
  })
  const alternarMenu = () =>
    setMenuCerrado((c) => {
      try {
        localStorage.setItem('gm-menu-cerrado', c ? '0' : '1')
      } catch {
        // sin almacenamiento: el menú igual se abre y se cierra, solo que no se recuerda
      }
      return !c
    })

  // Al cambiar de pantalla: el contenido vuelve arriba, se cierra el menú móvil
  // y la pestaña del navegador muestra dónde estás.
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0
    setMenuAbierto(false)
  }, [pathname])

  // Esc cierra el menú móvil; al pasar a pantalla ancha se cierra solo.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setMenuAbierto(false)
    const onResize = () => window.innerWidth > 900 && setMenuAbierto(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div className={`web${menuAbierto ? ' nav-open' : ''}${menuCerrado ? ' menu-cerrado' : ''}`}>
      <a className="ux-skip" href="#contenido" onClick={(e) => { e.preventDefault(); mainRef.current?.focus() }}>
        Saltar al contenido
      </a>

      {/* Barra superior: solo se ve en celular/tablet */}
      <header className="app-top">
        <button
          type="button"
          className="app-burger"
          onClick={() => setMenuAbierto(true)}
          aria-label="Abrir menú"
          aria-expanded={menuAbierto}
        >
          <Icono nombre="menu" size={22} />
        </button>
        <img className="lgl" src={logoDark} alt="Gold Metals App" />
        <img className="lgd" src={logoGold} alt="Gold Metals App" />
      </header>

      <Sidebar cerrado={menuCerrado} onAlternar={alternarMenu} />
      <div className="app-scrim" onClick={() => setMenuAbierto(false)} aria-hidden="true" />

      <section className={`main${/\/(consultar|editar)\//.test(pathname) ? ' vista-detalle' : ''}${/\/consultar\//.test(pathname) ? ' vista-consultar' : ''}${/\/editar\//.test(pathname) ? ' vista-editar' : ''}`} id="contenido" tabIndex={-1} ref={mainRef}>
        <Migas />
        <Outlet />
      </section>
    </div>
  )
}
