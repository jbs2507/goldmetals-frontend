// Confirmar el correo con el código de 6 dígitos (empleados nuevos con acceso). Todas devuelven { ok, datos } o { ok:false, error, campo }.
import { api, intentar } from '@/shared/services/api.js'

/** Escribe el código que llegó al correo y crea su contraseña. Si el código es correcto, la cuenta queda activa. Devuelve { mensaje }. */
export const verificarCorreo = (correo, codigo, contrasena) => intentar(api.post('/auth/verificar-correo', { correo, codigo, contrasena }))

/** "No me llegó": pide un código nuevo. El backend responde lo mismo exista o no el correo. */
export const reenviarCodigo = (correo) => intentar(api.post('/auth/reenviar-codigo', { correo }))
