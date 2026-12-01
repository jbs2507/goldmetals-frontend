import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/shared/hooks/useAuth.js";
import { obtenerIniciales } from "@/shared/services/auth.js";
import { actualizarMiPerfil } from "@/features/perfil/services/perfil.js";
import { MODULOS, DATOS_SENSIBLES } from "@/shared/services/permisos.js";
import SeguridadCuenta from "@/features/perfil/components/SeguridadCuenta.jsx";
import { filtrarSoloDigitos, filtrarSoloLetras, validarCampo } from "@/shared/utils/validaciones.js";

const fechaHora = (valor) => {
  if (!valor) return "Sin registro";
  const d = new Date(valor);
  return Number.isNaN(d.getTime())
    ? "Sin registro"
    : d.toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
};
const soloFecha = (valor) => {
  if (!valor) return "Sin registro";
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? "Sin registro" : d.toLocaleDateString("es-CO", { dateStyle: "long" });
};

export default function Perfil() {
  const navigate = useNavigate();
  const { usuario, recargarUsuario } = useAuth();

  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [guardando, setGuardando] = useState(false);

  if (!usuario) return null;

  const permisos = usuario.permisos || [];
  const modulos = MODULOS.filter((m) => permisos.includes(`${m.id}.ver`));
  const datos = DATOS_SENSIBLES.filter((d) => permisos.includes(`datos.${d.id}`));
  const activo = usuario.estado === "ACTIVO";

  const empezarEdicion = () => {
    setNombre(usuario.nombre_completo || "");
    setTelefono(usuario.telefono || "");
    setError("");
    setExito("");
    setEditando(true);
  };

  const cancelar = () => {
    setEditando(false);
    setError("");
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError("");

    const mensaje =
      validarCampo(nombre, { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 150 }) ||
      validarCampo(telefono, { soloDigitos: true, telefono: true });
    if (mensaje) {
      setError(mensaje);
      return;
    }

    setGuardando(true);
    const r = await actualizarMiPerfil({ nombre_completo: nombre.trim(), telefono: telefono.trim() });
    if (!r.ok) {
      setGuardando(false);
      setError(r.error);
      return;
    }
    await recargarUsuario();
    setGuardando(false);
    setEditando(false);
    setExito("Tus datos se actualizaron correctamente.");
  };

  return (
    <div className="usuarios-page perfil-page">
      <div className="usuarios-header">
        <div>
          <h1>Mi perfil</h1>
          <p>Tu información y los accesos que tienes en el sistema</p>
        </div>
        <button type="button" className="btn-volver-usuario" onClick={() => navigate("/dashboard")}>
          Volver
        </button>
      </div>

      <div className="usuario-form">
        {/* RESUMEN */}
        <section className="form-seccion perfil-resumen">
          <div className="perfil-avatar" aria-hidden="true">{obtenerIniciales(usuario.nombre_completo)}</div>
          <div className="perfil-resumen-datos">
            <h2>{usuario.nombre_completo}</h2>
            <p>{usuario.correo}</p>
            <div className="perfil-etiquetas">
              <span className="perfil-chip perfil-chip-rol">{usuario.rol || "Sin rol"}</span>
              <span className={`perfil-chip ${activo ? "perfil-chip-ok" : "perfil-chip-off"}`}>
                {activo ? "Activo" : "Inactivo"}
              </span>
            </div>
          </div>
          {!editando && (
            <button type="button" className="btn-guardar-usuario perfil-editar" onClick={empezarEdicion}>
              Editar mis datos
            </button>
          )}
        </section>

        {exito && <div className="ok-msg">{exito}</div>}

        {/* INFORMACIÓN PERSONAL */}
        <form onSubmit={guardar} noValidate>
          <section className="form-seccion">
            <div className="form-seccion-titulo">
              <h2>Información personal</h2>
              <p>
                {editando
                  ? "Puedes cambiar tu nombre y tu teléfono. El correo y el rol los cambia el administrador."
                  : "Datos de tu cuenta"}
              </p>
            </div>

            {editando ? (
              <div className="form-grid">
                <div className="form-campo">
                  <label htmlFor="perfil-nombre">Nombre completo</label>
                  <input
                    id="perfil-nombre"
                    type="text"
                    value={nombre}
                    maxLength={150}
                    onChange={(e) => setNombre(filtrarSoloLetras(e.target.value))}
                  />
                </div>
                <div className="form-campo">
                  <label htmlFor="perfil-telefono">Teléfono</label>
                  <input
                    id="perfil-telefono"
                    type="text"
                    inputMode="numeric"
                    placeholder="Ej. 3001234567"
                    value={telefono}
                    maxLength={15}
                    onChange={(e) => setTelefono(filtrarSoloDigitos(e.target.value))}
                  />
                </div>
              </div>
            ) : null}

            <div className="usuario-detalle-grid">
              {!editando && (
                <>
                  <div className="dato-usuario">
                    <span>Nombre completo</span>
                    <strong>{usuario.nombre_completo}</strong>
                  </div>
                  <div className="dato-usuario">
                    <span>Teléfono</span>
                    <strong>{usuario.telefono || "No registrado"}</strong>
                  </div>
                </>
              )}
              <div className="dato-usuario">
                <span>Correo</span>
                <strong>{usuario.correo}</strong>
              </div>
              <div className="dato-usuario">
                <span>Rol</span>
                <strong>{usuario.rol || "No asignado"}</strong>
              </div>
              <div className="dato-usuario">
                <span>Miembro desde</span>
                <strong>{soloFecha(usuario.fecha_creacion)}</strong>
              </div>
              <div className="dato-usuario">
                <span>Último acceso</span>
                <strong>{fechaHora(usuario.ultimo_acceso)}</strong>
              </div>
            </div>

            {error && <div className="mensaje-error-usuario">{error}</div>}

            {editando && (
              <div className="form-acciones-usuario">
                <button type="button" className="btn-cancelar-usuario" onClick={cancelar}>
                  Cancelar
                </button>
                <button type="submit" className="btn-guardar-usuario" disabled={guardando}>
                  {guardando ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            )}
          </section>
        </form>

        <SeguridadCuenta />

        {/* ACCESOS */}
        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>Mis accesos</h2>
            <p>Lo que tu rol te permite consultar en el sistema</p>
          </div>

          <h3 className="perfil-subtitulo">Módulos</h3>
          {modulos.length ? (
            <div className="perfil-etiquetas">
              {modulos.map((m) => (
                <span key={m.id} className="perfil-chip">{m.nombre}</span>
              ))}
            </div>
          ) : (
            <p className="perfil-vacio">Tu rol no tiene módulos habilitados.</p>
          )}

          <h3 className="perfil-subtitulo">Información sensible que puedes ver</h3>
          {datos.length ? (
            <div className="perfil-etiquetas">
              {datos.map((d) => (
                <span key={d.id} className="perfil-chip">{d.etiqueta}</span>
              ))}
            </div>
          ) : (
            <p className="perfil-vacio">Tu rol no ve precios, cantidades ni estadísticas.</p>
          )}
        </section>
      </div>
    </div>
  );
}
