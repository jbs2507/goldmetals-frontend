// Empleados, conectados a la API del backend (Supabase). Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Un empleado llega así: { id_empleado, nombre_completo, tipo_documento, numero_documento, telefono, cargo, direccion,
// correo, fecha_ingreso, fecha_finalizacion, estado } (las fechas como "AAAA-MM-DD").
import { api, intentar } from '@/shared/services/api.js'

export const listarEmpleados = () => intentar(api.get('/empleados'))
export const obtenerEmpleado = (id) => intentar(api.get(`/empleados/${id}`))
export const crearEmpleado = (datos) => intentar(api.post('/empleados', datos))
export const actualizarEmpleado = (id, cambios) => intentar(api.put(`/empleados/${id}`, cambios))
/** Sin estado, el backend alterna ACTIVO/INACTIVO. Al activar borra la fecha de finalización. */
export const cambiarEstadoEmpleado = (id, estado) => intentar(api.patch(`/empleados/${id}/estado`, estado ? { estado } : {}))
export const eliminarEmpleado = (id) => intentar(api.delete(`/empleados/${id}`))
/** Reenvía el código de confirmación de correo a un empleado con acceso que todavía no lo confirmó. Devuelve { enviado, mensaje }. */
export const reenviarCodigoEmpleado = (id) => intentar(api.post(`/empleados/${id}/reenviar-codigo`))
/** Le da acceso al sistema a un empleado que ya existe: crea su usuario y le envía el código de confirmación. datos: { cargo, correo }. */
export const darAccesoEmpleado = (id, datos) => intentar(api.post(`/empleados/${id}/dar-acceso`, datos))
/** Le quita el acceso al sistema: se elimina su usuario y el empleado pasa a la lista de empleados normales (no se borra). */
export const quitarAccesoEmpleado = (id) => intentar(api.post(`/empleados/${id}/quitar-acceso`))
/** Convierte a un cliente (persona natural) en empleado con acceso al sistema. datos: { cargo, correo }. Devuelve el empleado y codigo_enviado. */
export const crearEmpleadoDesdeCliente = (idCliente, datos) => intentar(api.post(`/empleados/desde-cliente/${idCliente}`, datos))
