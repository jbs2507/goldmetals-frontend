// Utilidades de ventas (estados, totales y formato).
// Regla de negocio: una venta nace de dos formas:
//  1) Venta directa de oro (no requiere procesamiento, no tiene pedido).
//  2) Pedido pagado en su totalidad (todo lo que lleva producción pasa primero por pedido).

/**
 * Una venta solo existe/se muestra cuando el pedido está pagado al 100 %.
 * Mientras el pago no esté completo no aparece en ningún lado.
 */
export const ventaVisible = (venta) => venta.pago_completo === true;

/** Fecha (ISO) del último estado por el que pasó la venta. */
export const fechaUltimoEstado = (venta) => {
  const h = venta.historial || [];
  return h.length ? h[h.length - 1].fecha : venta.fecha_estado || venta.fecha;
};

export const etiquetaEstadoVenta = (estado) =>
  ({
    REGISTRADA: "Registrada",
    DESPACHADA: "Despachada",
    ENTREGADA: "Entregada",
    ANULADA: "Anulada",
  }[estado] || estado || "—");

/** Suma el dinero de las ventas vigentes (sin anuladas), separado por moneda. */
export const totalesPorMoneda = (ventas) => {
  const t = {};
  ventas
    .filter((v) => v.estado !== "ANULADA")
    .forEach((v) => {
      const m = v.moneda || "COP";
      t[m] = (t[m] || 0) + (Number(v.precio) || 0);
    });
  return t;
};

export const formatoDinero = (valor, moneda = "COP") =>
  `${moneda} ${Number(valor || 0).toLocaleString(moneda === "USD" ? "en-US" : "es-CO", {
    minimumFractionDigits: moneda === "USD" ? 2 : 0,
    maximumFractionDigits: moneda === "USD" ? 2 : 0,
  })}`;

const ABREVIATURA_UNIDAD = { Gramos: "g", "g/t": "g/t" };

/**
 * Registro de venta listo para guardar a partir de lo que entrega el formulario.
 * La cantidad se guarda legible ("500 g") y también como número para poder editarla.
 */
export const construirVenta = (datos) => {
  const unidad = ABREVIATURA_UNIDAD[datos.unidad_medida] || datos.unidad_medida || "";
  const copia = { ...datos };
  [ "factura", "resultado_laboratorio" ].forEach((k) => {
    if (typeof Blob !== "undefined" && copia[k] instanceof Blob) copia[k] = copia[k].name || `${k}.pdf`;
  });
  return {
    ...copia,
    cantidad_numero: Number(datos.cantidad) || 0,
    cantidad: `${Number(datos.cantidad) || 0} ${unidad}`.trim(),
    precio: String(datos.precio ?? datos.valor_total ?? ""),
    documentos: Boolean(copia.factura && copia.resultado_laboratorio),
    pago_completo: true,
    produccion_lista: true,
  };
};
