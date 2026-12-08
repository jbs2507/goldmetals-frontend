// Vínculos de un insumo con compras (de dónde ingresó) y ventas (a dónde salió).
// Datos de ejemplo: se reemplazarán por la información real de la base de datos.
import { ultimaRespuesta } from "@/shared/services/api.js";
import { codigoPedido } from "@/features/pedidos/services/pedidos.js";

// Las compras y las ventas se leen de las listas que ya llegaron de la API (se precargan al iniciar sesión).
const comprasVinculo = () =>
  (ultimaRespuesta("/compras") || []).map((c) => ({
    id: String(c.id_compra),
    proveedor: c.proveedor,
    fecha: c.fecha_compra,
    anulada: c.estado === "ANULADA",
  }));

const ventasGuardadas = () => ultimaRespuesta("/ventas") || [];

/** Compras que se pueden asociar a un insumo (se excluyen las anuladas). */
export function comprasDisponibles() {
  return comprasVinculo().filter((c) => !c.anulada);
}

/** Ventas que se pueden asociar según el tipo de insumo (se excluyen las anuladas). */
export function ventasDisponibles(tipo) {
  const material = tipo === "ORO" ? "ORO_LINGOTE" : "ARENAS_POLIMETALICAS";
  return ventasGuardadas().filter((v) => v.estado !== "ANULADA" && v.tipo_material === material);
}

export function textoCompra(id) {
  if (!id) return "Sin compra asociada";
  const c = comprasVinculo().find((x) => x.id === String(id));
  return c ? `Compra #${c.id} · ${c.proveedor}` : `Compra #${id}`;
}

export function textoVenta(id) {
  if (!id) return "Aún no ha salido";
  const v = ventasGuardadas().find((x) => x.id_venta === Number(id));
  return v ? `Venta #${v.id_venta} · ${v.cliente}` : `Venta #${id}`;
}

const pedidosGuardados = () => ultimaRespuesta("/pedidos") || [];

/** El pedido al que pertenece un ingreso (el oro o material que sale de Producción nace de un pedido). */
export function textoPedido(id) {
  if (!id) return "Sin pedido";
  const p = pedidosGuardados().find((x) => x.id_pedido === Number(id));
  return p ? `${codigoPedido(p.id_pedido)} · ${p.cliente}` : codigoPedido(id);
}

/** De dónde entró el ingreso: una compra aprobada, una orden de producción o un registro manual. */
export function textoOrigen(m) {
  if (m.id_compra) return textoCompra(m.id_compra);
  if (m.id_orden_produccion) return `Producción · orden #${m.id_orden_produccion}`;
  return "Ingreso manual";
}

/** El origen del ingreso como código corto: COM-004 (compra), PRD-006 (orden de producción) o MAN (ingreso manual). */
/** Lo que se muestra como "Disponible": 0 si el ingreso ya está ligado a un pedido (queda reservado para él). */
export function disponibleMostrado(m) {
  return m.id_pedido ? 0 : m.disponible;
}

/** Código que identifica cada ingreso de insumo: ORO-001... para el oro y POL-001... para el material polimetálico. */
export function codigoInsumo(m, tipo) {
  const prefijo = (tipo ?? m.tipo_insumo) === "ORO" ? "ORO" : "POL";
  return `${prefijo}-${String(m.id_movimiento ?? m.id_insumo).padStart(3, "0")}`;
}

export function codigoOrigen(m) {
  const n = (v) => String(v).padStart(3, "0");
  if (m.id_compra) return `COM-${n(m.id_compra)}`;
  if (m.id_orden_produccion) return `PRD-${n(m.id_orden_produccion)}`;
  return "MAN";
}

/** Ventas que consumieron este ingreso (una línea por venta, con lo que tomó de él). Lista vacía si aún no ha salido. */
export function lineasVentas(m) {
  return (m.ventas || []).map((x) => {
    const v = ventasGuardadas().find((y) => y.id_venta === x.id_venta);
    const unidad = m.unidad_medida || "";
    return `${v ? `Venta #${v.id_venta} · ${v.cliente}` : `Venta #${x.id_venta}`} (${x.cantidad} ${unidad})`.trim();
  });
}
