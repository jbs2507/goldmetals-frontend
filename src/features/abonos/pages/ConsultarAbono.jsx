import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Permiso from "@/shared/components/Permiso.jsx";
import DocumentoAdjunto from "@/shared/components/DocumentoAdjunto.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { archivoElegido, EXT_PDF } from "@/shared/utils/validaciones.js";
import { subirDocumentos } from "@/shared/services/documentos.js";
import { etiquetaEstadoAbono, etiquetaMetodoPago, etiquetaTipoAbono, formatearValor } from "@/features/abonos/services/abonos.js";

export default function ConsultarAbono() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { lista: abonos, cargando, recargar } = useListaApi("/abonos");
  const abono = abonos.find((a) => a.id_abono === Number(id));

  // Si el comprobante no alcanzó a subirse al registrar, aquí se puede volver a cargar.
  const [archivo, setArchivo] = useState(null);
  const [errorArchivo, setErrorArchivo] = useState("");
  const [subiendo, setSubiendo] = useState(false);

  if (!abono && cargando) return <div className="pedidos-page" />;

  if (!abono) {
    return (
      <div className="pedidos-page">
        <div className="sin-pedidos">
          <h3>Abono no encontrado</h3>
          <p>El abono solicitado no existe.</p>
          <button className="btn-volver-pedido" onClick={() => navigate("/abonos")}>
            Volver
          </button>
        </div>
      </div>
    );
  }

  const subirComprobante = async () => {
    if (!archivo || subiendo) return;
    setSubiendo(true);
    setErrorArchivo("");
    const fallidos = await subirDocumentos("abono", abono.id_abono, [{ tipo: "COMPROBANTE_PAGO", archivo }]);
    setSubiendo(false);
    if (fallidos.length) return setErrorArchivo(fallidos[0].error);
    setArchivo(null);
    recargar();
  };

  return (
    <div className="pedidos-page">
      <div className="pedidos-header">
        <div>
          <h1>Consultar abono</h1>
        </div>
        <button className="btn-volver-pedido" onClick={() => navigate("/abonos")}>
          Volver
        </button>
      </div>

      <div className="pedido-form">
        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>{abono.codigo}</h2>
            <p>Datos del abono registrado</p>
          </div>

          <div className="pedido-detalle-grid">
            <div className="dato-pedido">
              <span>Pedido</span>
              <strong>{abono.codigo_pedido}</strong>
            </div>
            <div className="dato-pedido">
              <span>Cliente</span>
              <strong>{abono.cliente || "—"}</strong>
            </div>
            <div className="dato-pedido">
              <span>Tipo de abono</span>
              <strong>{etiquetaTipoAbono(abono.tipo_abono)}</strong>
            </div>
            <div className="dato-pedido">
              <span>Fecha del abono</span>
              <strong>{formatearFecha(abono.fecha_abono)}</strong>
            </div>
            <div className="dato-pedido">
              <span>Método de pago</span>
              <strong>{etiquetaMetodoPago(abono.metodo_pago)}</strong>
            </div>
            <div className="dato-pedido">
              <span>Cuenta bancaria</span>
              <strong>{abono.cuenta_bancaria || "No registrada"}</strong>
            </div>
            <div className="dato-pedido">
              <span>Estado</span>
              <strong>{etiquetaEstadoAbono(abono.estado)}</strong>
            </div>
            {abono.estado === "ANULADO" && (
              <div className="dato-pedido">
                <span>Motivo de la anulación</span>
                <strong>{abono.motivo_anulacion || "—"}</strong>
              </div>
            )}
            <Permiso dato="precios">
              <div className="dato-pedido">
                <span>Moneda</span>
                <strong>{abono.moneda}</strong>
              </div>
            </Permiso>
            <Permiso dato="precios">
              <div className="dato-pedido">
                <span>Valor del abono</span>
                <strong>{formatearValor(abono.valor, abono.moneda)}</strong>
              </div>
            </Permiso>
            <Permiso dato="precios">
              <div className="dato-pedido">
                <span>Valor total del pedido</span>
                <strong>{formatearValor(abono.valor_total_pedido, abono.moneda)}</strong>
              </div>
            </Permiso>
            <Permiso dato="precios">
              <div className="dato-pedido">
                <span>Saldo pendiente del pedido</span>
                <strong>{formatearValor(abono.saldo_pedido, abono.moneda)}</strong>
              </div>
            </Permiso>
          </div>
        </section>

        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>Comprobante</h2>
            <p>Comprobante de la transferencia o consignación</p>
          </div>

          <div className="documentos-unificados-grid">
            <DocumentoAdjunto
              titulo="Comprobante del abono"
              name="comprobante_abono"
              value={abono.comprobante || archivo}
              disabled={Boolean(abono.comprobante)}
              error={errorArchivo}
              onChange={(e) => {
                const { archivo: elegido, error } = archivoElegido(e, { extensiones: EXT_PDF });
                setErrorArchivo(error || "");
                setArchivo(elegido);
              }}
            />
          </div>

          {!abono.comprobante && (
            <Permiso accion="crear">
              <div className="form-acciones-pedido">
                <button type="button" className="btn-guardar-pedido" disabled={!archivo || subiendo} onClick={subirComprobante}>
                  {subiendo ? "Subiendo..." : "Subir comprobante"}
                </button>
              </div>
            </Permiso>
          )}
        </section>
      </div>
    </div>
  );
}
