import Permiso from "@/shared/components/Permiso.jsx";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { codigoPedido, etiquetaEstadoPedido } from "@/features/pedidos/services/pedidos.js";
import { cantidadTexto, codigoProduccion, etiquetaEstadoProduccion, formatoMonto } from "@/features/produccion/services/produccion.js";

/** Datos de una orden de producción (solo lectura): lo manda el pedido, no se edita a mano. */
export default function DatosProduccion({ produccion: p }) {
  return (
    <section className="form-seccion">
      <div className="form-seccion-titulo">
        <h2>Producción #{codigoProduccion(p.id_orden_produccion)}</h2>
        <p>Se creó sola al registrar el pedido {codigoPedido(p.id_pedido)} (estado del pedido: {etiquetaEstadoPedido(p.estado_pedido)})</p>
      </div>

      <div className="pedido-detalle-grid">
        <div className="dato-pedido"><span>Cliente</span><strong>{p.cliente}</strong></div>
        <div className="dato-pedido"><span>Pedido</span><strong>{codigoPedido(p.id_pedido)}</strong></div>
        <div className="dato-pedido"><span>Insumo / material</span><strong>{p.insumo}</strong></div>
        <div className="dato-pedido"><span>Producto</span><strong>{p.producto || "—"}</strong></div>
        <Permiso dato="cantidades"><div className="dato-pedido"><span>Cantidad pedida</span><strong>{cantidadTexto(p)}</strong></div></Permiso>
        <div className="dato-pedido"><span>Mina</span><strong>{p.mina || "—"}</strong></div>
        <div className="dato-pedido"><span>Acopio</span><strong>{p.acopio}</strong></div>
        <Permiso dato="precios"><div className="dato-pedido"><span>Monto (COP)</span><strong>{formatoMonto(p.monto)}</strong></div></Permiso>
        <div className="dato-pedido"><span>Estado</span><strong>{etiquetaEstadoProduccion(p.estado)}</strong></div>
        {p.empleado && <div className="dato-pedido"><span>Empleado encargado</span><strong>{p.empleado}</strong></div>}
        <div className="dato-pedido"><span>Fecha de inicio</span><strong>{formatearFecha(p.fecha_inicio)}</strong></div>
        <div className="dato-pedido"><span>Entrega estimada</span><strong>{formatearFecha(p.fecha_entrega_estimada)}</strong></div>
        {p.fecha_finalizacion && <div className="dato-pedido"><span>Fecha de finalización</span><strong>{formatearFecha(p.fecha_finalizacion)}</strong></div>}
        {(() => {
          const ult = [...(p.historial || [])].reverse().find((h) => h.motivo && h.estado !== "ANULADA");
          return ult ? <div className="dato-pedido"><span>Observaciones</span><strong>{ult.motivo}</strong></div> : null;
        })()}
        {p.estado === "ANULADA" && p.motivo_anulacion && <div className="dato-pedido"><span>Motivo de anulación</span><strong>{p.motivo_anulacion}</strong></div>}
      </div>

      {p.registros.length > 0 && (
        <Permiso dato="cantidades">
          <div className="pedido-detalles-lista">
            {p.registros.map((r) => (
              <div className="pedido-detalle-item" key={r.id_registro}>
                <div><span>Producido</span><strong>{Number(r.cantidad_producida).toLocaleString("es-CO", { maximumFractionDigits: 6 })} {p.unidad_medida}</strong></div>
                <div><span>Fecha de producción</span><strong>{formatearFecha(r.fecha_produccion)}</strong></div>
                <div><span>Empleado</span><strong>{r.empleado || "—"}</strong></div>
              </div>
            ))}
          </div>
        </Permiso>
      )}
    </section>
  );
}
