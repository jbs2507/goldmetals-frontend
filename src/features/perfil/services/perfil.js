// Mi perfil y cambio de contraseña del usuario en sesión (todas devuelven { ok, datos } o { ok:false, error, campo }).
import { api, intentar, renovarToken } from '@/shared/services/api.js'

/** datos = { nombre_completo, telefono }. El correo y el rol solo los cambia el administrador. */
export const actualizarMiPerfil = (datos) => intentar(api.put('/auth/perfil', datos))

/**
 * Cambia la contraseña de quien tiene la sesión abierta (pide la actual).
 * El backend cierra las demás sesiones y entrega un token nuevo para esta: se guarda aquí
 * para que quien cambió la contraseña no tenga que volver a iniciar sesión.
 */
export async function cambiarMiContrasena(contrasena_actual, contrasena_nueva) {
  const r = await intentar(api.post('/auth/cambiar-contrasena', { contrasena_actual, contrasena_nueva }))
  if (r.ok && r.datos.token) renovarToken(r.datos.token)
  return r
}

// ── Seguridad de la cuenta ──────────────────────────────────────────────

/** { activo, codigos_respaldo_restantes } de la verificación en dos pasos. */
export const estadoDosPasos = () => intentar(api.get('/auth/2fa'))
/** Paso 1: pide la contraseña y devuelve { secreto, uri } para agregarla en la app autenticadora. */
export const iniciarDosPasos = (contrasena) => intentar(api.post('/auth/2fa/iniciar', { contrasena }))
/** Paso 2: con el código que muestra la app. Devuelve { codigos_respaldo } (se muestran una sola vez). */
export const activarDosPasos = (codigo) => intentar(api.post('/auth/2fa/activar', { codigo }))
export const desactivarDosPasos = (contrasena, codigo) => intentar(api.post('/auth/2fa/desactivar', { contrasena, codigo }))

/** Cierra todas las sesiones abiertas (en cualquier dispositivo). Esta sigue con un token nuevo. */
export async function cerrarTodasMisSesiones() {
  const r = await intentar(api.post('/auth/cerrar-sesiones'))
  if (r.ok && r.datos.token) renovarToken(r.datos.token)
  return r
}
