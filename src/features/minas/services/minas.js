// Minas y acopios, conectados a la API del backend (base de datos). Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Una mina llega así:   { id_mina, nombre, departamento, municipio, estado, cantidad_acopios, acopios: [{ id_acopio, nombre, estado }] }
// Un acopio llega así:  { id_acopio, id_mina, mina (nombre), estado_mina, nombre, direccion, estado }
// Lo que se cree o cambie aquí se ve en los formularios de Compras, Pedidos, Ventas e Insumos (solo salen los ACTIVOS).
import { api, intentar } from '@/shared/services/api.js'

// ---- Minas ----
export const listarMinas = () => intentar(api.get('/minas'))
export const crearMina = (datos) => intentar(api.post('/minas', datos))
export const actualizarMina = (id, cambios) => intentar(api.put(`/minas/${id}`, cambios))
/** Sin estado, el backend alterna ACTIVO/INACTIVO. */
export const cambiarEstadoMina = (id, estado) => intentar(api.patch(`/minas/${id}/estado`, estado ? { estado } : {}))
export const eliminarMina = (id) => intentar(api.delete(`/minas/${id}`))

// ---- Acopios (cada uno pertenece a una mina) ----
export const listarAcopios = (idMina) => intentar(api.get(idMina ? `/minas/acopios?id_mina=${idMina}` : '/minas/acopios'))
export const crearAcopio = (datos) => intentar(api.post('/minas/acopios', datos))
export const actualizarAcopio = (id, cambios) => intentar(api.put(`/minas/acopios/${id}`, cambios))
export const cambiarEstadoAcopio = (id, estado) => intentar(api.patch(`/minas/acopios/${id}/estado`, estado ? { estado } : {}))
export const eliminarAcopio = (id) => intentar(api.delete(`/minas/acopios/${id}`))
