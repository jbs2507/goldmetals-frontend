// Recuperar la contraseña (flujo "¿Olvidaste tu contraseña?"). Todas devuelven { ok, datos } o { ok:false, error, campo }.
import { api, intentar } from '@/shared/services/api.js'

/** Pide el enlace al correo. El backend responde lo mismo exista o no el correo. */
export const solicitarRecuperacion = (correo, captcha) => intentar(api.post('/auth/olvide-contrasena', { correo, ...(captcha ? { captcha } : {}) }))

/** Cambia la contraseña con el token que viene en el enlace del correo. */
export const restablecerContrasena = (token, contrasena) =>
  intentar(api.post('/auth/restablecer-contrasena', { token, contrasena }))

/** Antes de mostrar el formulario: comprueba que el enlace sirva y de quién es. Devuelve { nombre }. No gasta el enlace. */
export const verificarEnlaceRestablecer = (token) => intentar(api.post('/auth/verificar-enlace', { token }))
