// Regalías de una compra: se calculan solas y quedan sumadas dentro del valor total.
//
// Regalía = peso × precio unitario × porcentaje / 100
// Valor total de la compra = peso × precio unitario + regalía
//
// El porcentaje se cambia aquí, en un solo sitio. Para el oro la regalía suele ser del 4 %,
// pero conviene confirmarlo con la ANM (Agencia Nacional de Minería) porque puede actualizarse.
export const PORCENTAJE_REGALIAS = 4;

/** Valor de la regalía con 2 decimales (el máximo que acepta la base de datos). Devuelve "" si falta peso o precio. */
export const calcularRegalias = (peso, precioUnitario, porcentaje = PORCENTAJE_REGALIAS) => {
  const p = Number(peso);
  const pr = Number(precioUnitario);
  if (!(p > 0) || !(pr > 0)) return "";
  return String(Math.round(p * pr * (porcentaje / 100) * 100) / 100);
};
