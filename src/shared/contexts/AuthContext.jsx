import { createContext, Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import {
  usuarioActual,
  haySesion as haySesionGuardada,
  guardarSesion,
  cerrarSesion as cerrarSesionGuardada,
  refrescarPerfil,
  limpiarRestosLocales,
} from '@/shared/services/auth.js'
import { EVENTO_SESION_EXPIRADA } from '@/shared/services/api.js'
import { precargarPrecios } from '@/shared/services/precios.js'
import { precargarListas } from '@/shared/services/precarga.js'

// Contexto global de autenticación: guarda quién tiene la sesión abierta
// y ofrece iniciarSesion / cerrarSesion a cualquier pantalla (ver hooks/useAuth.js).
export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => (haySesionGuardada() ? usuarioActual() : null))
  // Sube cuando cambian los permisos del usuario: se vuelve a dibujar la app con los permisos nuevos.
  const [version, setVersion] = useState(0)

  /** datos = { token, usuario } tal como lo devuelve el backend al iniciar sesión. */
  const iniciarSesion = useCallback((datos, recordar) => {
    guardarSesion(datos, recordar)
    setUsuario(usuarioActual())
    precargarPrecios() // para que ya estén listos cuando se abra el Dashboard
    precargarListas() // y las listas de los módulos, para que se abran sin esperar
  }, [])

  const cerrarSesion = useCallback(() => {
    cerrarSesionGuardada()
    setUsuario(null)
  }, [])

  // Si el backend dice que el token ya no sirve (venció o inactivaron al usuario), se cierra la sesión.
  useEffect(() => {
    window.addEventListener(EVENTO_SESION_EXPIRADA, cerrarSesion)
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, cerrarSesion)
  }, [cerrarSesion])

  // Al abrir la app con una sesión guardada: se revalida y se traen los permisos actuales.
  useEffect(() => {
    limpiarRestosLocales()
    if (!haySesionGuardada()) return undefined
    precargarPrecios()
    precargarListas()
    let activo = true
    refrescarPerfil().then((r) => {
      if (!activo) return
      if (r.ok && r.cambio) {
        setUsuario(usuarioActual())
        setVersion((v) => v + 1)
        precargarListas() // los permisos cambiaron: puede haber módulos nuevos para precargar
      } else if (!r.ok && (r.estado === 401 || r.estado === 403)) {
        cerrarSesion()
      }
      // Sin conexión (estado 0): se conserva la sesión y se vuelve a intentar al recargar.
    })
    return () => {
      activo = false
    }
  }, [cerrarSesion])

  /** Vuelve a pedir al backend los datos del usuario (por ejemplo, después de editar su perfil). */
  const recargarUsuario = useCallback(async () => {
    const r = await refrescarPerfil()
    if (r.ok) setUsuario(usuarioActual())
    return r
  }, [])

  const valor = useMemo(
    () => ({ usuario, haySesion: usuario !== null, iniciarSesion, cerrarSesion, recargarUsuario }),
    [usuario, iniciarSesion, cerrarSesion, recargarUsuario]
  )

  return (
    <AuthContext.Provider value={valor}>
      <Fragment key={version}>{children}</Fragment>
    </AuthContext.Provider>
  )
}
