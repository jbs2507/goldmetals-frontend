// Producción, conectada a la API del backend (Supabase). Las órdenes NO se registran a mano: el servidor crea una por cada
// producto de un pedido (PENDIENTE). Aquí solo se consultan y se les cambia el estado.
// Una orden llega así: { id_orden_produccion, id_pedido, estado_pedido, cliente, acopio, mina, insumo, tipo_insumo, producto,
// cantidad, unidad_medida, monto (COP), estado, motivo_anulacion, fecha_inicio, fecha_entrega_estimada, fecha_finalizacion,
// cantidad_producida, registros: [{ fecha_produccion, cantidad_producida, empleado }], historial: [{ estado, fecha, motivo }] }.
import { api, intentar } from "@/shared/services/api.js";

export const listarProducciones = () => intentar(api.get("/produccion"));
/**
 * Iniciar (EN_PROCESO), finalizar (FINALIZADA) o anular (ANULADA, con motivo). Al finalizar se puede indicar
 * { cantidad_producida, fecha_produccion, id_empleado }; el producto entra al inventario y, si era la última orden del pedido, este queda LISTO.
 */
export const cambiarEstadoProduccion = (id, estado, extra = {}) =>
  intentar(api.patch(`/produccion/${id}/estado`, { estado, ...extra }));

export const codigoProduccion = (id) => String(id).padStart(3, "0");

export const esOro = (p) => p.tipo_insumo === "ORO";

export const cantidadTexto = (p) => `${Number(p.cantidad).toLocaleString("es-CO", { maximumFractionDigits: 6 })} ${p.unidad_medida || ""}`.trim();

export const formatoMonto = (n) =>
  Number(n || 0).toLocaleString("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  });

export const etiquetaEstadoProduccion = (estado) =>
  ({
    PENDIENTE: "Pendiente",
    EN_PROCESO: "En proceso",
    FINALIZADA: "Finalizada",
    ANULADA: "Anulada",
  }[estado] || estado || "—");

/** Estados a los que puede pasar una orden: PENDIENTE -> EN_PROCESO -> FINALIZADA. */
export const estadosSiguientesProduccion = (estado) => ({ PENDIENTE: ["EN_PROCESO"], EN_PROCESO: ["FINALIZADA"] }[estado] || []);
