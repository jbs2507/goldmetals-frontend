import { useNavigate, useParams } from "react-router-dom";
import { obtenerUsuario } from "@/shared/services/auth.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

export default function ConsultarUsuario() {
  const navigate = useNavigate();
  const { id } = useParams();

  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista.
  const usuario = useRegistroRapido({ ruta: "/usuarios", idCampo: "id_usuario", id, obtener: obtenerUsuario, enVivo: true });

  return (
    <div className="usuarios-page">

      <div className="usuarios-header">
        <div>
          <h1>Consultar usuario</h1>
        </div>

        <button
          type="button"
          className="btn-volver-usuario"
          onClick={() => navigate("/usuarios")}
        >
          Volver
        </button>
      </div>

      {usuario === undefined ? (
        <div className="sin-usuarios"><h3>Cargando usuario...</h3></div>
      ) : usuario ? (
        <div className="usuario-form">

          <section className="form-seccion">

            <div className="form-seccion-titulo">
              <h2>Información del usuario</h2>

              <p>
                Datos registrados del usuario
              </p>
            </div>

            <div className="usuario-detalle-grid">

              <div className="dato-usuario">
                <span>
                  Nombre completo
                </span>

                <strong>
                  {usuario.nombre_completo}
                </strong>
              </div>

              <div className="dato-usuario">
                <span>
                  Correo
                </span>

                <strong>
                  {usuario.correo}
                </strong>
              </div>

              <div className="dato-usuario">
                <span>
                  Teléfono
                </span>

                <strong>
                  {usuario.telefono || "No registrado"}
                </strong>
              </div>

              <div className="dato-usuario">
                <span>Rol</span>
                <strong>{usuario.rol || "No asignado"}</strong>
              </div>

              <div className="dato-usuario">
                <span>
                  Estado
                </span>

                <strong
                  className={
                    usuario.estado === "ACTIVO"
                      ? "texto-estado-usuario-activo"
                      : "texto-estado-usuario-inactivo"
                  }
                >
                  {usuario.estado}
                </strong>
              </div>

              {usuario.correo_pendiente && (
                <div className="dato-usuario">
                  <span>Confirmación de correo</span>
                  <strong>
                    <span className="etiqueta-pendiente" title="Todavía no escribió el código que se le envió: su usuario sigue inactivo">
                      Correo sin confirmar
                    </span>
                  </strong>
                </div>
              )}

            </div>
          </section>

        </div>
      ) : (
        <div className="sin-usuarios">

          <h3>
            Usuario no encontrado
          </h3>

          <p>
            El usuario que deseas consultar no existe.
          </p>

        </div>
      )}

    </div>
  );
}