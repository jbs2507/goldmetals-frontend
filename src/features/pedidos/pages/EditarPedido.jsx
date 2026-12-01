import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatearFecha } from "@/shared/utils/fechas.js";
import {
  cambiarEstadoPedido,
  codigoPedido,
  estadosSiguientesPedido,
  etiquetaEstadoPedido,
} from "@/features/pedidos/services/pedidos.js";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import Permiso from "@/shared/components/Permiso.jsx";

const formatearValor = (valor, moneda) =>
  `$ ${Number(valor).toLocaleString(moneda === "USD" ? "en-US" : "es-CO", {
    minimumFractionDigits: moneda === "USD" ? 2 : 0,
    maximumFractionDigits: moneda === "USD" ? 2 : 0,
  })}`;

// En un pedido solo se puede cambiar el estado; el resto de datos queda bloqueado.
// ABIERTO -> EN PRODUCCIÓN -> LISTO los mueve Producción sola; aquí solo se marca ENTREGADO cuando el pedido está LISTO
// y el 10 % restante ya se abonó en el módulo Abonos (sin saldo pendiente).
export default function EditarPedido() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { lista: pedidos, cargando } = useListaApi("/pedidos");
  const pedido = pedidos.find((p) => p.id_pedido === Number(id));
  // Entregado solo aparece cuando ya no queda saldo por abonar.
  const sinSaldo = pedido ? (Number(pedido.saldo_pendiente) || 0) <= 0 : false;
  const siguientes = pedido && sinSaldo ? estadosSiguientesPedido(pedido.estado) : [];
  const [nuevoEstado, setNuevoEstado] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (!pedido && cargando) return <div className="pedidos-page" />;

  if (!pedido) {
    return (
      <div className="pedidos-page">
        <div className="sin-pedidos">
          <h3>Pedido no encontrado</h3>
          <p>El pedido solicitado no existe.</p>
          <button className="btn-volver-pedido" onClick={() => navigate("/pedidos")}>
            Volver
          </button>
        </div>
      </div>
    );
  }

  const opciones = [pedido.estado, ...siguientes];
  const elegido = nuevoEstado || pedido.estado;
  const sinCambios = elegido === pedido.estado;

  // Lo que se necesita para entregar: todos los productos finalizados en Producción y el saldo (10 %) abonado.
  const productos = (pedido.detalles || []).filter((d) => d.estado_produccion !== "ANULADA");
  const productosListos = productos.filter((d) => d.estado_produccion === "FINALIZADA").length;
  const mostrarRequisitos = pedido.estado === "LISTO";

  const saldo = Number(pedido.saldo_pendiente) || 0;
  const hayAbonoPendiente = saldo > 0 && pedido.estado !== "ANULADO";

  const guardar = async (e) => {
    e.preventDefault();
    if (sinCambios || enviando) return;
    setEnviando(true);
    setError("");
    // Se guarda en la base de datos (con su fecha e historial) para que el listado lo refleje.
    const r = await cambiarEstadoPedido(pedido.id_pedido, elegido);
    setEnviando(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    navigate("/pedidos");
  };

  return (
    <div className="pedidos-page">
      <div className="pedidos-header">
        <div>
          <h1>Editar pedido</h1>
        </div>

        <button className="btn-volver-pedido" onClick={() => navigate("/pedidos")}>
          Volver
        </button>
      </div>

      <form className="pedido-form" onSubmit={guardar}>
        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>{codigoPedido(pedido.id_pedido)}</h2>
            <p>Datos del pedido (no se pueden modificar)</p>
          </div>

          <div className="pedido-detalle-grid">
            <div className="dato-pedido">
              <span>Cliente</span>
              <strong>{pedido.cliente}</strong>
            </div>
            <div className="dato-pedido">
              <span>Mina de origen</span>
              <strong>{pedido.mina || "—"}</strong>
            </div>
            <div className="dato-pedido">
              <span>Acopio</span>
              <strong>{pedido.acopio}</strong>
            </div>
            <div className="dato-pedido">
              <span>Fecha del pedido</span>
              <strong>{formatearFecha(pedido.fecha_pedido)}</strong>
            </div>
            <div className="dato-pedido">
              <span>Fecha del estado actual</span>
              <strong>{formatearFecha(pedido.fecha_estado || pedido.fecha_pedido)}</strong>
            </div>
            <div className="dato-pedido">
              <span>Valor total</span>
              <strong>{formatearValor(pedido.valor_total, pedido.moneda)}</strong>
            </div>
            <div className="dato-pedido">
              <span>Valor abonado</span>
              <strong>{formatearValor(pedido.valor_pagado, pedido.moneda)}</strong>
            </div>
          </div>
        </section>

        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>Estado del pedido</h2>
            <p>El pedido pasa solo a En producción y a Listo según avance Producción. Aquí se marca Entregado cuando ya está Listo y pagado al 100 %.</p>
          </div>

          <div className="form-grid">
            <div className="form-campo">
              <label htmlFor="estado_pedido">Estado</label>
              <select
                id="estado_pedido"
                value={elegido}
                onChange={(e) => setNuevoEstado(e.target.value)}
                disabled={siguientes.length === 0}
              >
                {opciones.map((estado) => (
                  <option key={estado} value={estado}>
                    {etiquetaEstadoPedido(estado)}
                  </option>
                ))}
              </select>
              {siguientes.length === 0 && (
                <small>
                  {pedido.estado === "ENTREGADO" || pedido.estado === "ANULADO"
                    ? "Este pedido ya está en su último estado."
                    : pedido.estado === "LISTO" && !sinSaldo
                      ? "Para entregar, primero abona el 10 % restante en el módulo Abonos."
                      : "Todavía no se puede entregar: Producción debe finalizar todas sus órdenes."}
                </small>
              )}
            </div>
          </div>


          {mostrarRequisitos && (
            <ul className="requisitos-entrega">
              <li className="cumplido">
                Producción: {productosListos} de {productos.length} {productos.length === 1 ? "producto finalizado" : "productos finalizados"}
              </li>
              <li className={sinSaldo ? "cumplido" : "pendiente"}>
                Pago: {sinSaldo ? "pagado al 100 %" : `falta abonar ${formatearValor(saldo, pedido.moneda)} (el 10 % restante) en el módulo Abonos`}
              </li>
            </ul>
          )}
        </section>

        {error && <span className="err">{error}</span>}

        <div className="form-acciones-pedido">
          <button type="button" className="btn-cancelar-pedido" onClick={() => navigate("/pedidos")}>
            Cancelar
          </button>
          <button type="submit" className="btn-guardar-pedido" disabled={sinCambios || enviando}>
            Guardar estado
          </button>
        </div>
      </form>

      {hayAbonoPendiente && (
        <div className="pedido-form">
          <section className="form-seccion">
            <div className="form-seccion-titulo">
              <h2>Saldo pendiente</h2>
              <p>
                Faltan {formatearValor(saldo, pedido.moneda)} para pagar el pedido al 100 %. El saldo se abona desde el módulo Abonos; con el pedido Listo y pagado completo ya se puede vender desde Ventas.
              </p>
            </div>

            <Permiso modulo="abonos" accion="crear">
              <div className="form-acciones-pedido">
                <button type="button" className="btn-guardar-pedido" onClick={() => navigate(`/abonos/registrar?pedido=${pedido.id_pedido}`)}>
                  Registrar abono
                </button>
              </div>
            </Permiso>
          </section>
        </div>
      )}
    </div>
  );
}
