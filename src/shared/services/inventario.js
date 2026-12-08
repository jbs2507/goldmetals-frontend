// Inventario de insumos conectado a la API (Supabase). Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Un movimiento llega así: { id_movimiento, sentido, manual, id_insumo, tipo_insumo ("ORO"|"POLIMETALICO"), nombre,
// unidad_medida, cantidad, id_mina, mina, id_acopio, acopio, fecha_ingreso, id_compra, id_venta, estado, motivo_anulacion }.
// El oro entra con las compras aprobadas; los materiales polimetálicos entran a mano (crearMaterial); ambos salen con la venta.
import { api, intentar } from "@/shared/services/api.js";

export const listarInventario = () => intentar(api.get("/inventario"));
/** Ingreso manual de un material polimetálico (cantidad en g/t). */
export const crearMaterial = (datos) => intentar(api.post("/inventario/materiales", datos));
export const actualizarMaterial = (id, datos) => intentar(api.put(`/inventario/materiales/${id}`, datos));
/** Anula un ingreso manual (el motivo es obligatorio). */
export const anularIngreso = (id, motivo) => intentar(api.patch(`/inventario/${id}/anular`, { motivo }));

/** Agregar una mina o un acopio nuevo desde el formulario. */
export const crearMina = (datos) => intentar(api.post("/catalogos/minas", datos));
export const crearAcopio = (datos) => intentar(api.post("/catalogos/acopios", datos));
