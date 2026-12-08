// Pedidos, conectados a la API del backend (Supabase). Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Un pedido llega así: { id_pedido, id_cliente, cliente, id_acopio, acopio, mina, fecha_pedido ("AAAA-MM-DDTHH:mm"), fecha_entrega,
// fecha_estado, estado, motivo_anulacion, moneda, tasa_cambio, valor_total, valor_pagado, saldo_pendiente,
// detalles: [{ id_insumo, insumo, tipo_insumo, unidad_medida, producto, detalle_producto, cantidad, precio_unitario, valor_total,
//             id_orden_produccion, estado_produccion }],
// pagos: [{ id_pago, fecha_pago, valor, cuenta_bancaria, comprobante }], historial: [{ estado, fecha, motivo }] }.
// Al registrar un pedido el servidor crea solo una orden de producción por cada producto del detalle.
import { api, intentar } from "@/shared/services/api.js";

export const listarPedidos = () => intentar(api.get("/pedidos"));
export const obtenerPedido = (id) => intentar(api.get(`/pedidos/${id}`));
export const crearPedido = (datos) => intentar(api.post("/pedidos", datos));
/** Entregar (solo un pedido LISTO) o anular (exige el motivo). Los demás estados los mueve Producción sola. */
export const cambiarEstadoPedido = (id, estado, motivo) =>
  intentar(api.patch(`/pedidos/${id}/estado`, motivo ? { estado, motivo } : { estado }));

export const codigoPedido = (id) => `PED-${String(id).padStart(3, "0")}`;

/** Un pedido está pagado al 100 % cuando lo pagado cubre el valor total. */
export const pagoCompletoPedido = (p) =>
  Number(p.valor_total) > 0 && Number(p.valor_pagado) >= Number(p.valor_total);

// Flujo del pedido: ABIERTO -> EN_PRODUCCION -> LISTO los mueve Producción; la persona solo marca ENTREGADO (desde LISTO).
export const estadosSiguientesPedido = (estado) => (estado === "LISTO" ? ["ENTREGADO"] : []);

export const etiquetaEstadoPedido = (estado) =>
  ({
    ABIERTO: "Abierto",
    EN_PRODUCCION: "En producción",
    LISTO: "Listo",
    ENTREGADO: "Entregado",
    ANULADO: "Anulado",
  }[estado] || estado || "—");

/** Material de una línea del pedido (se le puede pasar la línea completa o solo el nombre del insumo). */
export const materialDeInsumo = (detalle) => {
  const oro = detalle && typeof detalle === "object" ? detalle.tipo_insumo === "ORO" : detalle === "Oro";
  return oro ? "Oro en lingote" : "Arenas polimetálicas";
};
