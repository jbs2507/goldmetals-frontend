import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import ProveedorForm from "@/features/proveedores/components/ProveedorForm.jsx";
import { obtenerProveedor } from "@/features/proveedores/services/proveedores.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

const ConsultarProveedor = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista.
  const proveedor = useRegistroRapido({ ruta: "/proveedores", idCampo: "id_proveedor", id, obtener: obtenerProveedor });

  if (proveedor === undefined) {
    return (
      <div className="proveedores-page">
        <div className="sin-proveedores"><h3>Cargando proveedor...</h3></div>
      </div>
    );
  }

  if (!proveedor) {
    return (
      <div className="proveedores-page">
        <div className="sin-proveedores">
          <h3>Proveedor no encontrado</h3>
          <p>No fue posible encontrar la información solicitada.</p>
          <button type="button" className="btn-volver-proveedor" onClick={() => navigate("/proveedores")}>
            ← Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="proveedores-page">

      <div className="proveedores-header">
        <div>
          <h1>
            Consultar proveedor
          </h1>
        </div>

        <button
          type="button"
          className="btn-volver-proveedor"
          onClick={() => navigate("/proveedores")}
        >
          ← Volver
        </button>
      </div>

      <ProveedorForm
        modo="consultar"
        proveedor={proveedor}
      />

      <div className="consulta-acciones-proveedor">
      </div>

    </div>
  );
};

export default ConsultarProveedor;