import { useNavigate, useParams } from "react-router-dom";
import RolForm from "@/features/roles/components/RolForm.jsx";
import { obtenerRol } from "@/shared/services/permisos.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

export default function ConsultarRol() {
  const navigate = useNavigate();
  const { id } = useParams();
  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista.
  const rol = useRegistroRapido({ ruta: "/roles", idCampo: "id_rol", id, obtener: obtenerRol });

  return (
    <div className="roles-page">
      <div className="roles-header">
        <div>
          <h1>Consultar rol</h1>
        </div>

        <button type="button" className="btn-volver-rol" onClick={() => navigate("/roles")}>
          Volver
        </button>
      </div>

      {rol === undefined ? (
        <div className="sin-roles"><h3>Cargando rol...</h3></div>
      ) : rol ? (
        <RolForm
          key={JSON.stringify(rol)}
          modo="consultar"
          datosIniciales={rol}
          soloLectura
          onGuardar={() => {}}
          onCancelar={() => navigate("/roles")}
        />
      ) : (
        <div className="sin-roles">
          <h3>Rol no encontrado</h3>
          <p>El rol que deseas consultar no existe.</p>
        </div>
      )}
    </div>
  );
}
