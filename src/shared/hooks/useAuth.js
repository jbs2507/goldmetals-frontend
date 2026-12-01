import { useContext } from 'react'
import { AuthContext } from '@/shared/contexts/AuthContext.jsx'

/** Hook: { usuario, haySesion, iniciarSesion(usuario, recordar), cerrarSesion(), recargarUsuario() }. */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
