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

export default function ConsultarInsumoPolimetalico() {
  const navigate = useNavigate();
  const { id } = useParams();
  // Cada ingreso de material es un movimiento del inventario (se muestra al instante si ya estaba cargado).
  const { lista: movimientos, cargando } = useListaApi("/inventario");
  const insumo = movimientos.find((m) => m.tipo_insumo === "POLIMETALICO" && m.id_movimiento === Number(id));

  if (!insumo && cargando) {
    return (
      <div className="insumos-polimetalicos-page">
        <div className="sin-insumos-polimetalicos"><h3>Cargando insumo...</h3></div>
      </div>
    );
  }

  if (!insumo) {
    return (
      <div className="insumos-polimetalicos-page">
        <div className="sin-insumos-polimetalicos">
          <h3>Insumo no encontrado</h3>

          <p>
            El insumo polimetálico solicitado
            no existe.
          </p>

          <button
            className="btn-volver-insumo-polimetalico"
            onClick={() =>
              navigate("/insumos?tipo=polimetalico")
            }
          >
            Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="insumos-polimetalicos-page">
      <div className="insumos-polimetalicos-header">
        <div>
          <h1>
            Consultar insumo polimetálico
          </h1>
        </div>

        <button
          className="btn-volver-insumo-polimetalico"
          onClick={() =>
            navigate("/insumos?tipo=polimetalico")
          }
        >
          Volver
        </button>
      </div>

      <div className="insumo-polimetalico-form">
        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>
              Información del insumo
            </h2>

            <p>
              Datos principales del material
              polimetálico
            </p>
          </div>

          <div className="insumo-polimetalico-detalle-grid">
            <div className="dato-insumo-polimetalico">
              <span>Código</span>
              <strong>{codigoInsumo(insumo)}</strong>
            </div>

            <div className="dato-insumo-polimetalico">
              <span>Nombre</span>
              <strong>
                {insumo.nombre}
              </strong>
            </div>

            <Permiso dato="cantidades">
              <div className="dato-insumo-polimetalico">
                <span>Cantidad</span>
                <strong>{insumo.cantidad}</strong>
              </div>
            </Permiso>

            <div className="dato-insumo-polimetalico">
              <span>Unidad de medida</span>
              <strong>
                {formatearUnidad(
                  insumo.unidad_medida
                )}
              </strong>
            </div>

            <div className="dato-insumo-polimetalico">
              <span>Mina de origen</span>
              <strong>
                {insumo.mina}
              </strong>
            </div>

            <div className="dato-insumo-polimetalico">
              <span>Acopio</span>
              <strong>{insumo.acopio}</strong>
            </div>

            <div className="dato-insumo-polimetalico">
              <span>Fecha de ingreso</span>
              <strong>{formatearFecha(insumo.fecha_ingreso)}</strong>
            </div>

            <div className="dato-insumo-polimetalico">
              <span>Origen</span>
              <strong>{textoOrigen(insumo)}</strong>
            </div>

            <div className="dato-insumo-polimetalico">
              <span>Pedido asociado</span>
              <strong>{textoPedido(insumo.id_pedido)}</strong>
            </div>

            <div className="dato-insumo-polimetalico">
              <span>Disponible de este ingreso</span>
              <strong>{insumo.disponible === null || insumo.disponible === undefined ? "—" : `${disponibleMostrado(insumo)} ${insumo.unidad_medida}`}</strong>
            </div>

            <div className="dato-insumo-polimetalico">
              <span>Venta asociada</span>
              <strong>
                {lineasVentas(insumo).length
                  ? lineasVentas(insumo).map((l) => <div key={l}>{l}</div>)
                  : "Aún no ha salido"}
              </strong>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}