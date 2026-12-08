import { useNavigate, useParams } from "react-router-dom";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { codigoInsumo, disponibleMostrado, textoOrigen, textoPedido, lineasVentas } from "@/features/insumos/services/insumosVinculos.js";
import Permiso from "@/shared/components/Permiso.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";

const formatearUnidad = (unidad) => {
  const unidades = {
    g: "Gramos (g)",
    "g/t": "Gramos por tonelada (g/t)",
  };

  return unidades[unidad] || unidad;
};

export default function ConsultarInsumoOro() {
  const navigate = useNavigate();
  const { id } = useParams();
  // Cada ingreso de oro es un movimiento del inventario real (lo genera una compra aprobada).
  const { lista: movimientos, cargando } = useListaApi("/inventario");
  const insumo = movimientos.find((m) => m.tipo_insumo === "ORO" && m.id_movimiento === Number(id));

  if (!insumo && cargando) {
    return (
      <div className="insumos-oro-page">
        <div className="sin-insumos-oro"><h3>Cargando insumo...</h3></div>
      </div>
    );
  }

  if (!insumo) {
    return (
      <div className="insumos-oro-page">

        <div className="sin-insumos-oro">

          <h3>
            Insumo no encontrado
          </h3>

          <p>
            El insumo de oro solicitado no existe.
          </p>

          <button
            className="btn-volver-insumo-oro"
            onClick={() => navigate("/insumos")}
          >
            Volver
          </button>

        </div>

      </div>
    );
  }

  return (
    <div className="insumos-oro-page">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="insumos-oro-header">

        <div>

          <h1>
            Consultar insumo de oro
          </h1>

        </div>

        <button
          className="btn-volver-insumo-oro"
          onClick={() => navigate("/insumos")}
        >
          Volver
        </button>

      </div>

      {/* =====================================================
          INFORMACIÓN DEL INSUMO
      ===================================================== */}

      <div className="insumo-oro-form">

        <section className="form-seccion">

          <div className="form-seccion-titulo">

            <h2>
              Información del insumo
            </h2>

            <p>
              Datos principales del insumo de oro
            </p>

          </div>

          <div className="insumo-oro-detalle-grid">

            <div className="dato-insumo-oro">
              <span>Código</span>
              <strong>{codigoInsumo(insumo, "ORO")}</strong>
            </div>

            <div className="dato-insumo-oro">

              <span>
                Nombre
              </span>

              <strong>
                {insumo.nombre}
              </strong>

            </div>

            <Permiso dato="cantidades">
              <div className="dato-insumo-oro">
                <span>Cantidad</span>
                <strong>{insumo.cantidad}</strong>
              </div>
            </Permiso>

            <div className="dato-insumo-oro">

              <span>
                Unidad de medida
              </span>

              <strong>
                {formatearUnidad(
                  insumo.unidad_medida
                )}
              </strong>

            </div>

            <div className="dato-insumo-oro">
              <span>Fecha de ingreso</span>
              <strong>{formatearFecha(insumo.fecha_ingreso)}</strong>
            </div>

            <div className="dato-insumo-oro">
              <span>Acopio</span>
              <strong>{insumo.acopio}</strong>
            </div>

            <div className="dato-insumo-oro">
              <span>Origen</span>
              <strong>{textoOrigen(insumo)}</strong>
            </div>

            <div className="dato-insumo-oro">
              <span>Pedido asociado</span>
              <strong>{textoPedido(insumo.id_pedido)}</strong>
            </div>

            <div className="dato-insumo-oro">
              <span>Disponible de este ingreso</span>
              <strong>{insumo.disponible === null || insumo.disponible === undefined ? "—" : `${disponibleMostrado(insumo)} ${insumo.unidad_medida}`}</strong>
            </div>

            <div className="dato-insumo-oro">
              <span>Venta asociada</span>
              <strong>
                {lineasVentas(insumo).length
                  ? lineasVentas(insumo).map((l) => <div key={l}>{l}</div>)
                  : "Aún no ha salido"}
              </strong>
            </div>

            <div className="dato-insumo-oro">
              <span>Estado</span>
              <strong>
                {insumo.estado === "ANULADO"
                  ? `Anulado${insumo.motivo_anulacion ? `: ${insumo.motivo_anulacion}` : ""}`
                  : "Vigente"}
              </strong>
            </div>

          </div>

        </section>

      </div>

    </div>
  );
}