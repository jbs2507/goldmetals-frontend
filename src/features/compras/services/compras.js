// Compras, conectadas a la API del backend (Supabase). Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Una compra llega así: { id_compra, fecha_compra ("AAAA-MM-DD"), id_proveedor, proveedor, id_acopio, acopio, departamento, moneda, tasa_cambio,
// valor_total, estado, motivo_anulacion, detalles: [{ id_insumo, insumo, id_mina, id_ley, ley_nombre, peso, ley, precio_unitario, valor_regalias,
// valor_total }], historial: [{ estado, fecha, motivo }], documentos: [...] }.
// El formulario trabaja con nombres propios (fechaCompra, idProveedor...): aFormulario / aApi hacen la traducción.
import { api, intentar } from "@/shared/services/api.js";
import { documentoDe } from "@/shared/services/documentos.js";

export const listarCompras = () => intentar(api.get("/compras"));
export const obtenerCompra = (id) => intentar(api.get(`/compras/${id}`));
export const crearCompra = (datos) => intentar(api.post("/compras", datos));
export const actualizarCompra = (id, datos) => intentar(api.put(`/compras/${id}`, datos));
/** Anular (exige el motivo). Las compras nacen aprobadas: ya no se aprueban a mano. */
export const cambiarEstadoCompra = (id, estado, motivo) =>
  intentar(api.patch(`/compras/${id}/estado`, motivo ? { estado, motivo } : { estado }));

/** La compra del servidor, con los nombres que usa el formulario. */
export function aFormulario(compra) {
  if (!compra) return null;
  const d = (compra.detalles && compra.detalles[0]) || {};
  const texto = (v) => (v === null || v === undefined ? "" : String(v));
  return {
    fechaCompra: compra.fecha_compra,
    idProveedor: texto(compra.id_proveedor),
    idAcopio: texto(compra.id_acopio),
    departamento: texto(compra.departamento), // el de la compra (o el de la mina de su acopio)
    moneda: compra.moneda,
    tasaCambio: texto(compra.tasa_cambio),
    idInsumo: texto(d.id_insumo), // se conservan al guardar: el formulario solo maneja una línea de oro
    idMina: texto(d.id_mina),
    peso: texto(d.peso),
    idLey: texto(d.id_ley), // la ley del oro elegida (módulo Leyes)
    precioUnitario: texto(d.precio_unitario),
    valorRegalias: texto(d.valor_regalias),
    estado: compra.estado,
    certificadoOrigen: documentoDe(compra, "CERTIFICADO_ORIGEN"),
    resultadoLaboratorio: documentoDe(compra, "RESULTADO_LABORATORIO"),
    factura: documentoDe(compra, "FACTURA"),
  };
}

/** Lo que entrega el formulario, con los nombres que espera el servidor (el valor total lo calcula el servidor). */
export function aApi(datos) {
  return {
    fecha_compra: datos.fechaCompra,
    id_proveedor: datos.idProveedor,
    id_acopio: datos.idAcopio,
    departamento: datos.departamento || null,
    moneda: datos.moneda,
    tasa_cambio: datos.moneda === "USD" ? datos.tasaCambio : null,
    detalles: [
      {
        id_insumo: datos.idInsumo || null, // vacío: el servidor usa el insumo "Oro"
        id_mina: datos.idMina || null,
        peso: datos.peso,
        id_ley: datos.idLey || null,
        ley: null, // la ley ahora sale del módulo Leyes (id_ley)
        precio_unitario: datos.precioUnitario,
        valor_regalias: datos.valorRegalias,
      },
    ],
  };
}

// Campo del servidor -> campo del formulario (para mostrar el error junto al campo que corresponde).
export const CAMPO_FORMULARIO = {
  fecha_compra: "fechaCompra",
  id_proveedor: "idProveedor",
  id_acopio: "idAcopio",
  departamento: "departamento",
  moneda: "moneda",
  tasa_cambio: "tasaCambio",
  peso: "peso",
  ley: "idLey",
  id_ley: "idLey",
  precio_unitario: "precioUnitario",
  valor_regalias: "valorRegalias",
  estado: "estado",
};

export const NOMBRES_DOC_COMPRA = {
  CERTIFICADO_ORIGEN: "Certificado de origen",
  RESULTADO_LABORATORIO: "Resultado de laboratorio",
  FACTURA: "Factura",
};

/** $ 5.500.000 (COP) o $ 3.200,00 (USD), igual que el resto de listados. */
export const formatoValorCompra = (valor, moneda) =>
  `$${Number(valor || 0).toLocaleString(moneda === "USD" ? "en-US" : "es-CO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: moneda === "USD" ? 2 : 0,
  })}`;
