// Ventas, conectadas a la API del backend (Supabase). Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Una venta llega así: { id_venta, origen ("DIRECTA"|"PEDIDO"), id_cliente, cliente, id_acopio, acopio, mina, tipo_material,
// cantidad, precio (valor total), precio_unitario, moneda, tasa_cambio, fecha_venta, estado, pais_destino, direccion_puerto,
// contacto_entrega_*, encargado_transporte, placa_vehiculo, historial, documentos }.
// Hay dos clases de venta: la DIRECTA de oro y la de un PEDIDO (oro o arenas; el pedido debe estar LISTO o ENTREGADO y pagado al 100 %).
// En las dos, el material sale del inventario del acopio.
// Las pantallas de ventas usan nombres propios (pedido, fecha, cantidad "40 g"...): deApi / aApi hacen la traducción.
import { api, intentar } from "@/shared/services/api.js";
import { documentoDe } from "@/shared/services/documentos.js";

export const listarVentas = () => intentar(api.get("/ventas"));
export const obtenerVenta = (id) => intentar(api.get(`/ventas/${id}`));
export const crearVenta = (datos) => intentar(api.post("/ventas", datos));
export const actualizarVenta = (id, datos) => intentar(api.put(`/ventas/${id}`, datos));
/** Despachar, entregar o anular (anular exige el motivo). */
export const cambiarEstadoVenta = (id, estado, motivo) =>
  intentar(api.patch(`/ventas/${id}/estado`, motivo ? { estado, motivo } : { estado }));

export const NOMBRES_DOC_VENTA = { FACTURA: "Factura", RESULTADO_LABORATORIO: "Resultado de laboratorio" };

const ES_ORO = (v) => v.tipo_material === "ORO_LINGOTE";

/** La venta del servidor, con los nombres que usan las pantallas de ventas. */
export function deApi(v) {
  if (!v) return v;
  return {
    ...v,
    pedido: v.origen === "DIRECTA" ? "Venta directa" : `PED-${String(v.id_pedido).padStart(3, "0")}`,
    tipo_material: ES_ORO(v) ? "Oro en lingote" : "Arenas polimetálicas",
    unidad_medida: ES_ORO(v) ? "Gramos" : "g/t",
    cantidad_numero: v.cantidad,
    cantidad: `${v.cantidad} ${ES_ORO(v) ? "g" : "g/t"}`,
    precio: String(v.precio),
    fecha: v.fecha_venta,
    factura: documentoDe(v, "FACTURA"),
    resultado_laboratorio: documentoDe(v, "RESULTADO_LABORATORIO"),
    documentos: Boolean(documentoDe(v, "FACTURA") && documentoDe(v, "RESULTADO_LABORATORIO")),
    tasa_cambio: v.tasa_cambio ?? "",
  };
}

/** Lo que entrega el formulario, con los nombres y ids que espera el servidor (cliente, mina y acopio se eligen por nombre). */
export function aApi(datos, { clientes = [], minas = [] } = {}) {
  const cliente = clientes.find((c) => c.nombre === datos.cliente);
  const mina = minas.find((m) => m.nombre === datos.mina);
  const acopio = mina ? mina.acopios.find((a) => a.nombre === datos.acopio) : null;
  return {
    origen: datos.origen,
    id_pedido: datos.id_pedido ?? null,
    tipo_material: datos.tipo_material === "Arenas polimetálicas" ? "ARENAS_POLIMETALICAS" : "ORO_LINGOTE",
    ley: datos.tipo_material === "Arenas polimetálicas" ? datos.ley : null,
    id_cliente: cliente ? cliente.id_cliente : null,
    id_acopio: acopio ? acopio.id_acopio : null,
    cantidad: datos.cantidad,
    precio_unitario: datos.precio_unitario,
    moneda: datos.moneda,
    tasa_cambio: datos.moneda === "USD" ? datos.tasa_cambio : null,
    fecha_venta: datos.fecha,
    pais_destino: datos.pais_destino,
    direccion_puerto: datos.direccion_puerto,
    contacto_entrega_nombre: datos.contacto_entrega_nombre,
    contacto_entrega_telefono: datos.contacto_entrega_telefono,
    encargado_transporte: datos.encargado_transporte,
    placa_vehiculo: datos.placa_vehiculo,
    estado: datos.estado,
  };
}

// Campo del servidor -> campo del formulario (para mostrar el error junto al campo que corresponde).
export const CAMPO_FORMULARIO_VENTA = {
  id_pedido: "pedido",
  tipo_material: "tipo_material",
  ley: "ley",
  id_cliente: "cliente",
  id_acopio: "acopio",
  cantidad: "cantidad",
  precio_unitario: "precio_unitario",
  moneda: "moneda",
  tasa_cambio: "tasa_cambio",
  fecha_venta: "fecha",
  pais_destino: "pais_destino",
  direccion_puerto: "direccion_puerto",
  contacto_entrega_nombre: "contacto_entrega_nombre",
  contacto_entrega_telefono: "contacto_entrega_telefono",
  encargado_transporte: "encargado_transporte",
  placa_vehiculo: "placa_vehiculo",
};
