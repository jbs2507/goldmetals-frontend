import { useNavigate, useParams } from "react-router-dom";
import Permiso from "@/shared/components/Permiso.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import DocumentosCargados from "@/shared/components/DocumentosCargados.jsx";
import DocumentoAdjunto from "@/shared/components/DocumentoAdjunto.jsx";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { etiquetaEstadoPedido } from "@/features/pedidos/services/pedidos.js";
import { etiquetaTipoAbono } from "@/features/abonos/services/abonos.js";
import { etiquetaEstadoProduccion } from "@/features/produccion/services/produccion.js";

const formatearValor = (valor, moneda) => {
  if (moneda === "USD") {
    return `$ ${Number(valor).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return `$ ${Number(valor).toLocaleString("es-CO")}`;
};

export default function ConsultarPedido() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { lista: pedidos, cargando } = useListaApi("/pedidos");

  const pedido = pedidos.find(
    (item) => item.id_pedido === Number(id)
  );

  if (!pedido && cargando) return <div className="pedidos-page" />;

  if (!pedido) {
    return (
      <div className="pedidos-page">

        <div className="sin-pedidos">
          <h3>Pedido no encontrado</h3>
          <p>El pedido solicitado no existe.</p>

          <button
            className="btn-volver-pedido"
            onClick={() => navigate("/pedidos")}
          >
            Volver
          </button>
        </div>

      </div>
    );
  }

  return (
    <div className="pedidos-page">

      <div className="pedidos-header">
        <div>
          <h1>Consultar pedido</h1>
        </div>

        <button
          className="btn-volver-pedido"
          onClick={() => navigate("/pedidos")}
        >
          Volver
        </button>
      </div>

      <div className="pedido-form">

        <section className="form-seccion">

          <div className="form-seccion-titulo">
            <h2>Información del pedido</h2>
            <p>Datos principales del pedido registrado</p>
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
              <span>Fecha de entrega</span>
              <strong>{formatearFecha(pedido.fecha_entrega)}</strong>
            </div>

            <div className="dato-pedido">
              <span>Estado</span>
              <strong>{etiquetaEstadoPedido(pedido.estado)}</strong>
            </div>

            <div className="dato-pedido">
              <span>Fecha del estado</span>
              <strong>{formatearFecha(pedido.fecha_estado || pedido.fecha_pedido)}</strong>
            </div>

            <div className="dato-pedido">
              <span>Moneda</span>
              <strong>{pedido.moneda}</strong>
            </div>

            <Permiso dato="precios"><div className="dato-pedido">
              <span>Tasa de cambio</span>
              <strong>
                {pedido.tasa_cambio || "No aplica"}
              </strong>
            </div></Permiso>

            <Permiso dato="precios"><div className="dato-pedido">
              <span>Valor total</span>
              <strong>
                {formatearValor(
                  pedido.valor_total,
                  pedido.moneda
                )}
              </strong>
            </div></Permiso>

            <Permiso dato="precios"><div className="dato-pedido">
              <span>Valor abonado</span>
              <strong>
                {formatearValor(
                  pedido.valor_pagado,
                  pedido.moneda
                )}
              </strong>
            </div></Permiso>

            <Permiso dato="precios"><div className="dato-pedido">
              <span>Saldo pendiente (10 %)</span>
              <strong>
                {formatearValor(
                  pedido.saldo_pendiente,
                  pedido.moneda
                )}
              </strong>
            </div></Permiso>

          </div>

        </section>

        <section className="form-seccion">

          <div className="form-seccion-titulo">
            <h2>Detalle del pedido</h2>
            <p>Insumos incluidos en el pedido</p>
          </div>

          <div className="pedido-detalles-lista">

            {pedido.detalles.map((detalle, index) => (
              <div
                className="pedido-detalle-item"
                key={index}
              >
                <div>
                  <span>Producto</span>
                  <strong>{detalle.producto}</strong>
                </div>

                <div>
                  <span>Detalle del producto</span>
                  <strong>{detalle.detalle_producto}</strong>
                </div>

                <div>
                  <span>Insumo (código)</span>
                  <strong>{detalle.codigo_insumo || detalle.insumo || "—"}</strong>
                </div>

                <div>
                  <span>Producción</span>
                  <strong>{etiquetaEstadoProduccion(detalle.estado_produccion)}</strong>
                </div>

                <Permiso dato="cantidades"><div>
                  <span>Cantidad</span>
                  <strong>{detalle.cantidad} {detalle.unidad_medida}</strong>
                </div></Permiso>

                {detalle.cantidad_insumo !== null && detalle.cantidad_insumo !== undefined && (
                  <Permiso dato="cantidades"><div>
                    <span>Cantidad registrada en el insumo</span>
                    <strong>{detalle.cantidad_insumo} {detalle.unidad_medida}</strong>
                  </div></Permiso>
                )}

                <Permiso dato="precios"><div>
                  <span>Precio unitario</span>
                  <strong>
                    {formatearValor(
                      detalle.precio_unitario,
                      pedido.moneda
                    )}
                  </strong>
                </div></Permiso>

                <Permiso dato="precios"><div>
                  <span>Valor total</span>
                  <strong>
                    {formatearValor(
                      detalle.valor_total,
                      pedido.moneda
                    )}
                  </strong>
                </div></Permiso>
              </div>
            ))}

          </div>

        </section>

        {(pedido.estado === "ENTREGADO" || pedido.certificado_entrega) && (
          <section className="form-seccion">

            <div className="form-seccion-titulo">
              <h2>Certificado de entrega</h2>
              <p>Certificado del 10 % firmado cuando el cliente recibió el pedido</p>
            </div>

            <div className="documentos-unificados-grid">
              <DocumentoAdjunto
                titulo="Certificado de entrega (10 %)"
                name="certificado_entrega"
                value={pedido.certificado_entrega}
                disabled
              />
            </div>

          </section>
        )}

        <Permiso dato="precios"><section className="form-seccion">

          <div className="form-seccion-titulo">
            <h2>Abonos del pedido</h2>
            <p>El abono inicial (90 %) nace con el pedido; el saldo se abona desde el módulo Abonos</p>
          </div>

          <div className="pedido-detalles-lista">

            {pedido.abonos.map((abono) => (
              <div
                className="pedido-detalle-item pedido-pago-consulta"
                key={abono.id_abono}
              >
                <div>
                  <span>Abono</span>
                  <strong>
                    {abono.codigo} · {etiquetaTipoAbono(abono.tipo_abono)}
                    {abono.estado === "ANULADO" ? " (anulado)" : ""}
                  </strong>
                </div>

                <div>
                  <span>Fecha del abono</span>
                  <strong>{formatearFecha(abono.fecha_abono)}</strong>
                </div>

                <div>
                  <span>Valor</span>
                  <strong>{formatearValor(abono.valor, pedido.moneda)}</strong>
                </div>

                <div>
                  <span>Método de pago</span>
                  <strong>{abono.metodo_pago === "TRANSFERENCIA" || !abono.metodo_pago ? "Transferencia" : abono.metodo_pago}</strong>
                </div>

                <div>
                  <span>Cuenta bancaria</span>
                  <strong>
                    {abono.cuenta_bancaria || "No registrada"}
                  </strong>
                </div>

                <div>
                  <span>Comprobante</span>
                  <DocumentosCargados
                    titulo="Comprobante del abono"
                    documentos={[{ titulo: "Comprobante del abono", valor: abono.comprobante }]}
                  />
                </div>
              </div>
            ))}

          </div>

          {Number(pedido.saldo_pendiente) > 0 && pedido.estado !== "ANULADO" && (
            <Permiso modulo="abonos" accion="crear">
              <div className="form-acciones-pedido">
                <button
                  type="button"
                  className="btn-guardar-pedido"
                  onClick={() => navigate(`/abonos/registrar?pedido=${pedido.id_pedido}`)}
                >
                  Registrar abono del saldo
                </button>
              </div>
            </Permiso>
          )}

        </section></Permiso>

      </div>

    </div>
  );
}