import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import DatosProduccion from "@/features/produccion/components/DatosProduccion.jsx";
import HistorialProduccion from "@/features/produccion/components/HistorialProduccion.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";

const ConsultarProduccion = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const { lista: producciones, cargando } = useListaApi("/produccion");
  const encontrada = producciones.find((p) => p.id_orden_produccion === Number(id));

  if (!encontrada && cargando) return <div className="produccion-page" />;

  if (!encontrada) {
    return (
      <div className="produccion-page">
        <div className="sin-producciones">
          <h3>Producción no encontrada</h3>
          <p>No fue posible encontrar la información solicitada.</p>
          <button type="button" className="btn-volver-produccion" onClick={() => navigate("/produccion")}>
            ← Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="produccion-page">
      <div className="produccion-header">
        <div>
          <h1>Consultar producción</h1>
        </div>

        <div className="produccion-header-acciones">
          <HistorialProduccion produccion={encontrada} />

          <button type="button" className="btn-volver-produccion" onClick={() => navigate("/produccion")}>
            ← Volver
          </button>
        </div>
      </div>

      <div className="pedido-form">
        <DatosProduccion produccion={encontrada} />
      </div>
    </div>
  );
};

export default ConsultarProduccion;
