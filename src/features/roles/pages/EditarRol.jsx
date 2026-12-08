import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import RolForm from "@/features/roles/components/RolForm.jsx";
import { actualizarRol, obtenerRol } from "@/shared/services/permisos.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

export default function EditarRol() {
  const navigate = useNavigate();
  const { id } = useParams();
  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista;
  // refrescar:false para no pisar lo que la persona ya esté escribiendo.
  const rol = useRegistroRapido({ ruta: "/roles", idCampo: "id_rol", id, obtener: obtenerRol, refrescar: false });
  const [error, setError] = useState("");

  const guardar = async (datos) => {
    const r = await actualizarRol(id, datos);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    navigate("/roles");
  };

  if (rol === undefined) {
    return (
      <div className="roles-page">
        <div className="sin-roles"><h3>Cargando rol...</h3></div>
      </div>
    );
  }

  if (!rol) {
    return (
      <div className="roles-page">
        <div className="sin-roles">
          <h3>Rol no encontrado</h3>
          <p>El rol que deseas editar no existe.</p>
        </div>

        <div className="consulta-acciones-rol">
          <button type="button" className="btn-volver-rol" onClick={() => navigate("/roles")}>
            Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="roles-page">
      <div className="roles-header">
        <div>
          <h1>Editar rol</h1>
        </div>

        <button type="button" className="btn-volver-rol" onClick={() => navigate("/roles")}>
          Volver
        </button>
      </div>

      <RolForm
        modo="editar"
        datosIniciales={rol}
        onGuardar={guardar}
        onCancelar={() => navigate("/roles")}
        error={error}
      />
    </div>
  );
}
