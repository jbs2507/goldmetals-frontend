import { useNavigate, useParams } from "react-router-dom";
import InsumoPolimetalicoForm from "@/features/insumosPolimetalicos/components/InsumoPolimetalicoForm.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { actualizarMaterial } from "@/shared/services/inventario.js";

const VOLVER = "/insumos?tipo=polimetalico";

export default function EditarInsumoPolimetalico() {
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

  if (!insumo || !insumo.manual || insumo.estado === "ANULADO") {
    return (
      <div className="insumos-polimetalicos-page">
        <div className="sin-insumos-polimetalicos">
          <h3>{insumo ? "Este ingreso no se puede editar" : "Insumo no encontrado"}</h3>

          <p>
            {insumo
              ? "Los ingresos anulados quedan solo para consulta."
              : "El insumo polimetálico que deseas editar no existe."}
          </p>

          <button
            className="btn-volver-insumo-polimetalico"
            onClick={() => navigate(VOLVER)}
          >
            Volver
          </button>
        </div>
      </div>
    );
  }

  // Si el servidor rechaza algo, el formulario muestra su mensaje y no se cierra.
  const actualizarInsumo = async (datos) => {
    const r = await actualizarMaterial(insumo.id_movimiento, datos);
    if (r.ok) navigate(VOLVER);
    return r;
  };

  return (
    <div className="insumos-polimetalicos-page">
      <div className="insumos-polimetalicos-header">
        <div>
          <h1>
            Editar insumo polimetálico
          </h1>
        </div>

        <button
          className="btn-volver-insumo-polimetalico"
          onClick={() => navigate(VOLVER)}
        >
          Volver
        </button>
      </div>

      <InsumoPolimetalicoForm
        modo="editar"
        datosIniciales={insumo}
        onGuardar={actualizarInsumo}
        onCancelar={() => navigate(VOLVER)}
      />
    </div>
  );
}
