// Datos de contacto de los clientes. Se usan para asociar nombre y número de contacto
// de la entrega a cada venta. Se leen de la lista de clientes que ya llegó de la API (base de datos).
import { ultimaRespuesta } from "@/shared/services/api.js";

export const contactoDeCliente = (nombre) => {
  const cliente = (ultimaRespuesta("/clientes") || []).find((c) => c.nombre === nombre);
  return cliente ? { nombre: cliente.nombre, telefono: cliente.telefono } : null;
};
