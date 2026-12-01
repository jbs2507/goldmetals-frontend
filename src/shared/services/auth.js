// Sesión y usuarios, conectados a la API del backend (Supabase).
// La contraseña nunca se guarda en el navegador: el backend devuelve un token (JWT) al iniciar sesión.
import { api, intentar, obtenerToken, guardarToken, borrarToken } from '@/shared/services/api.js'

const K_SESION = 'gm-sesion'
const K_USUARIO = 'gm-usuario'

export const ROL_ADMIN = 'Administrador'

// ─────────────────────────────────────────────────────────────
// ACCESO
// ─────────────────────────────────────────────────────────────

/**
 * Inicia sesión. Devuelve { ok, datos: { token, usuario } } o { ok:false, error, campo }.
 * Si la persona tiene la verificación en dos pasos, la primera vez devuelve datos: { requiere_2fa: true }: se pide el código y se repite con extra.codigo_2fa.
 * extra.captcha es el resultado del desafío de seguridad (solo si el backend lo tiene activado).
 */
export const autenticar = (correo, clave, recordarme, extra = {}) =>
  intentar(api.post('/auth/login', { correo, contrasena: clave, recordarme: Boolean(recordarme), ...extra }))

/**
 * Trae del backend los datos y permisos actuales del usuario en sesión (y comprueba que el token siga vigente).
 * Devuelve { ok, cambio } — cambio: true si cambiaron sus permisos o su rol.
 */
export async function refrescarPerfil() {
  const r = await intentar(api.get('/auth/me'))
  if (!r.ok) return r
  const antes = usuarioActual()
  guardarUsuario(r.datos.usuario)
  const cambio = !antes || antes.rol !== r.datos.usuario.rol || JSON.stringify(antes.permisos) !== JSON.stringify(r.datos.usuario.permisos)
  return { ok: true, cambio }
}

// ─────────────────────────────────────────────────────────────
// MÓDULO USUARIOS (todas devuelven { ok, datos } o { ok:false, error })
// ─────────────────────────────────────────────────────────────

export const listarUsuarios = () => intentar(api.get('/usuarios'))
export const obtenerUsuario = (id) => intentar(api.get(`/usuarios/${id}`))
/** datos = { nombre_completo, correo, telefono, contrasena, id_rol, estado }. */
export const crearUsuario = (datos) => intentar(api.post('/usuarios', datos))
export const actualizarUsuario = (id, cambios) => intentar(api.put(`/usuarios/${id}`, cambios))
export const eliminarUsuario = (id) => intentar(api.delete(`/usuarios/${id}`))
/** El administrador confirma el correo de un usuario sin que escriba el código: queda confirmado y activo. Devuelve { activado, mensaje }. */
export const confirmarCorreoUsuario = (id) => intentar(api.post(`/usuarios/${id}/confirmar-correo`))

// ─────────────────────────────────────────────────────────────
// SESIÓN EN EL NAVEGADOR
// ─────────────────────────────────────────────────────────────

/** Guarda la sesión. Con "Recordarme" persiste; si no, se cierra al cerrar el navegador. */
export function guardarSesion({ token, usuario }, recordar) {
  const guardar = recordar ? localStorage : sessionStorage
  const otro = recordar ? sessionStorage : localStorage
  otro.removeItem(K_SESION)
  otro.removeItem(K_USUARIO)
  guardarToken(token, recordar)
  guardar.setItem(K_SESION, 'true')
  guardar.setItem(K_USUARIO, JSON.stringify(usuario))
}

// Actualiza los datos del usuario en el mismo lugar donde está guardada la sesión.
function guardarUsuario(usuario) {
  const almacen = localStorage.getItem(K_USUARIO) ? localStorage : sessionStorage.getItem(K_USUARIO) ? sessionStorage : null
  if (almacen) almacen.setItem(K_USUARIO, JSON.stringify(usuario))
}

export function haySesion() {
  const marca = localStorage.getItem(K_SESION) === 'true' || sessionStorage.getItem(K_SESION) === 'true'
  return marca && Boolean(obtenerToken())
}

// Se llama MUCHAS veces por pantalla (cada <Permiso> de cada fila de una tabla). Convertir el texto guardado en
// objeto es lo caro, así que solo se repite cuando el texto cambia: si no, se devuelve el mismo objeto ya listo.
let usuarioRaw = null
let usuarioObjeto = null

export function usuarioActual() {
  const raw = localStorage.getItem(K_USUARIO) || sessionStorage.getItem(K_USUARIO)
  if (raw === usuarioRaw) return usuarioObjeto
  usuarioRaw = raw
  try {
    usuarioObjeto = raw ? JSON.parse(raw) : null
  } catch {
    usuarioObjeto = null
  }
  return usuarioObjeto
}

export function cerrarSesion() {
  ;[localStorage, sessionStorage].forEach((s) => {
    s.removeItem(K_SESION)
    s.removeItem(K_USUARIO)
  })
  borrarToken()
}

/** Borra los datos de la versión anterior (usuarios y roles guardados en el navegador, con contraseñas de prueba). */
export function limpiarRestosLocales() {
  ;['gm-usuarios', 'gm-roles'].forEach((k) => localStorage.removeItem(k))
}

export function obtenerIniciales(nombre = '') {
  const p = nombre.trim().split(/\s+/).filter(Boolean)
  if (!p.length) return 'U'
  return (p[0][0] + (p[1] ? p[1][0] : '')).toUpperCase()
}
