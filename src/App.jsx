import { useEffect, useState } from 'react'

import AppRoutes from '@/routes.jsx'
import TituloPestana from '@/shared/components/TituloPestana.jsx'

export default function App() {

  const [theme, setTheme] = useState(
    () => localStorage.getItem('gm-theme') || 'light'
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('gm-theme', theme)
  }, [theme])

  const toggle = () => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'))
  }

  return (
    <>
      <TituloPestana />
      <AppRoutes theme={theme} onToggleTheme={toggle} />
    </>
  )
}
