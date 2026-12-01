// Clientes, conectados a la API del backend (Supabase). Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Un cliente llega así: { id_cliente, tipo_cliente ("NATURAL"|"JURIDICA"), nombre, tipo_documento (código), numero_documento,
// representante_nombre, representante_correo, pais, telefono, correo, estado }.
import { api, bajarArchivo, intentar, subirArchivo } from '@/shared/services/api.js'

export const listarClientes = () => intentar(api.get('/clientes'))
export const obtenerCliente = (id) => intentar(api.get(`/clientes/${id}`))
export const crearCliente = (datos) => intentar(api.post('/clientes', datos))
export const actualizarCliente = (id, cambios) => intentar(api.put(`/clientes/${id}`, cambios))
/** Sin estado, el backend alterna ACTIVO/INACTIVO. */
export const cambiarEstadoCliente = (id, estado) => intentar(api.patch(`/clientes/${id}/estado`, estado ? { estado } : {}))
export const eliminarCliente = (id) => intentar(api.delete(`/clientes/${id}`))

// ---- Contrato de colaboración del cliente (el sistema lo arma con los datos del cliente) ----
// GET /clientes/:id/contratos -> { estado: "SIN_CONTRATO"|"GENERADO"|"EN_NOTARIA"|"FIRMADO", vigente, faltan: ["ciudad", ...], alias_sugerido, contratos: [...] }
// Un contrato: { id_contrato, estado, fecha_contrato, alias, fecha_generacion, usuario_genera, fecha_notaria, fecha_firma, id_documento, historial }
export const listarContratos = (idCliente) => intentar(api.get(`/clientes/${idCliente}/contratos`))
/** datos: { fecha_contrato, alias, ciudad, direccion, representante_documento, guardar_en_ficha } */
export const generarContrato = (idCliente, datos) => intentar(api.post(`/clientes/${idCliente}/contratos`, datos))
export const marcarContratoEnNotaria = (idCliente, idContrato) => intentar(api.patch(`/clientes/${idCliente}/contratos/${idContrato}/notaria`))
/** El contrato como archivo (Blob): formato "docx" o "pdf". */
export const bajarContrato = (idCliente, idContrato, formato = 'docx') => bajarArchivo(`/clientes/${idCliente}/contratos/${idContrato}/archivo?formato=${formato}`)
/** Sube el contrato firmado y escaneado (PDF): el contrato pasa a FIRMADO. */
export const subirContratoFirmado = (idCliente, idContrato, archivo) =>
  intentar(subirArchivo(`/clientes/${idCliente}/contratos/${idContrato}/firmado?nombre=${encodeURIComponent(archivo.name || 'contrato_firmado.pdf')}`, archivo))
