// Proveedores, conectados a la API del backend (Supabase). Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Un proveedor llega así: { id_proveedor, tipo_proveedor ("NATURAL"|"JURIDICA"), razon_social, tipo_documento (código),
// numero_documento, estado }.
import { api, intentar } from '@/shared/services/api.js'

export const listarProveedores = () => intentar(api.get('/proveedores'))
export const obtenerProveedor = (id) => intentar(api.get(`/proveedores/${id}`))
export const crearProveedor = (datos) => intentar(api.post('/proveedores', datos))
export const actualizarProveedor = (id, cambios) => intentar(api.put(`/proveedores/${id}`, cambios))
/** Sin estado, el backend alterna ACTIVO/INACTIVO. */
export const cambiarEstadoProveedor = (id, estado) => intentar(api.patch(`/proveedores/${id}/estado`, estado ? { estado } : {}))
export const eliminarProveedor = (id) => intentar(api.delete(`/proveedores/${id}`))
