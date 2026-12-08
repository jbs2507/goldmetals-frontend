import { useLocation } from 'react-router-dom'
import { moduloDeRuta, puede, puedeVerDato } from '@/shared/services/permisos.js'
import { usuarioActual, ROL_ADMIN } from '@/shared/services/auth.js'

/** Hook: permisos referidos al módulo de la pantalla actual. */
export function usePermisos() {
  const { pathname } = useLocation()
  const { modulo } = moduloDeRuta(pathname)
  return {
    modulo,
    puede: (accion, mod = modulo) => (mod ? puede(mod, accion) : true),
    puedeVerDato: puedeVerDato,
    esAdmin: usuarioActual()?.rol === ROL_ADMIN,
    rol: usuarioActual()?.rol || '',
  }
}
