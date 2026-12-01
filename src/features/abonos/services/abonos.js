// Abonos: los pagos de los pedidos (el 90 % inicial con que nace el pedido y el saldo del 10 %), conectados a la API del backend.
// Todas devuelven { ok, datos } o { ok:false, error, campo, estado }.
// Un abono llega así: { id_abono, codigo ("ABO-001"), id_pedido, codigo_pedido, cliente, moneda, tipo_abono ("INICIAL" | "SALDO"),
//   fecha_abono ("AAAA-MM-DDTHH:mm"), valor, cuenta_bancaria, estado ("VIGENTE" | "ANULADO"), motivo_anulacion, comprobante,
//   valor_total_pedido, valor_pagado_pedido, saldo_pedido }.
// El abono inicial lo crea el servidor junto con el pedido; aquí se registra el saldo y se anulan los abonos hechos por error.
import { api, intentar } from "@/shared/services/api.js";

export const crearAbono = (datos) => intentar(api.post("/abonos", datos));
/** Anula un abono (el motivo es obligatorio). El abono inicial no se anula: se anula el pedido. */
export const anularAbono = (id, motivo) => intentar(api.patch(`/abonos/${id}/anular`, { motivo }));

export const codigoAbono = (id) => `ABO-${String(id).padStart(3, "0")}`;

export const etiquetaTipoAbono = (tipo) => ({ INICIAL: "Inicial (90 %)", SALDO: "Saldo" }[tipo] || tipo || "—");
export const etiquetaMetodoPago = (metodo) => ({ TRANSFERENCIA: "Transferencia", EFECTIVO: "Efectivo" }[metodo] || metodo || "Transferencia");
export const etiquetaEstadoAbono = (estado) => ({ VIGENTE: "Vigente", ANULADO: "Anulado" }[estado] || estado || "—");

export const formatearValor = (valor, moneda) =>
  `$ ${Number(valor).toLocaleString(moneda === "USD" ? "en-US" : "es-CO", {
    minimumFractionDigits: moneda === "USD" ? 2 : 0,
    maximumFractionDigits: moneda === "USD" ? 2 : 0,
  })}`;
