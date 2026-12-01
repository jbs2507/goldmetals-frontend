import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { crearUsuario } from "@/shared/services/auth.js";
import { listarRoles } from "@/shared/services/permisos.js";
import { ultimaRespuesta } from "@/shared/services/api.js";
import { filtrarSoloDigitos, filtrarSoloLetras, validarCampo, validarContrasenaNueva } from "@/shared/utils/validaciones.js";
import Modal from "@/shared/components/Modal.jsx";
import { textoRepetidoEnLista } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { useListaValidacion } from "@/shared/hooks/useListaValidacion.js";
import Usuarios from "./Usuarios.jsx";

export default function RegistrarUsuario() {
  const navigate = useNavigate();

  const [nombreCompleto, setNombreCompleto] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [rol, setRol] = useState("");
  const [contrasena, setContrasena] = useState("");
  // Los roles ya vistos en la lista se usan de una vez; la lista se actualiza por detrás.
  const [roles, setRoles] = useState(() => (ultimaRespuesta("/roles") || []).filter((x) => x.estado === "ACTIVO"));
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  // Los roles disponibles salen de la base de datos (solo los activos).
  useEffect(() => {
    listarRoles().then((r) => {
      if (r.ok) setRoles(r.datos.filter((x) => x.estado === "ACTIVO"));
      else setError(r.error);
    });
  }, []);

  // Usuarios ya registrados: para avisar EN VIVO si el correo ya existe.
  const usuarios = useListaValidacion("/usuarios");

  // Todas las reglas en un solo lugar: se revisan mientras se escribe y otra vez al guardar.
  const calcularErrores = (v) => {
    const e = {};
    const errNombre = validarCampo(v.nombre_completo, { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 150 });
    if (errNombre) e.nombre_completo = errNombre;
    const errCorreo = validarCampo(v.correo, { requerido: true, tipo: "email", longitudMax: 150 });
    if (errCorreo) e.correo = errCorreo;
    else if (textoRepetidoEnLista(usuarios, { campo: "correo", valor: v.correo, campoId: "id_usuario" })) {
      e.correo = "Este correo ya está registrado";
    }
    const errTelefono = validarCampo(v.telefono, { soloDigitos: true, telefono: true });
    if (errTelefono) e.telefono = errTelefono;
    const errClave = validarContrasenaNueva(v.contrasena);
    if (errClave) e.contrasena = errClave;
    if (!v.rol) e.rol = "Seleccione el rol";
    return e;
  };

  const { errores, alCambiar, validar, errorServidor } = useErroresVivo(
    { nombre_completo: nombreCompleto, correo, telefono, rol, contrasena },
    calcularErrores
  );

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (Object.keys(validar()).length > 0) return;

    setEnviando(true);
    const r = await crearUsuario({
      nombre_completo: nombreCompleto.trim(),
      correo: correo.trim(),
      telefono: telefono.trim(),
      contrasena,
      id_rol: Number(rol),
      estado: "ACTIVO",
    });
    setEnviando(false);

    if (!r.ok) {
      if (r.estado === 409 || r.campo === "correo") errorServidor("correo", r.error);
      else setError(r.error);
      return;
    }

    navigate("/usuarios");
  };

  // El registro es una ventana emergente sobre la lista de usuarios.
  return (
    <>
      <Usuarios />
      <Modal
        titulo="Registrar usuario"
        subtitulo="Ingresa los datos del nuevo usuario"
        ancho={640}
        onCerrar={() => navigate("/usuarios")}
      >
      <form
        className="usuario-form"
        onSubmit={manejarSubmit}
        onChange={alCambiar}
        onBlur={alCambiar}
      >
        <section className="form-seccion">

          <div className="form-seccion-titulo">
            <h2>Información del usuario</h2>

            <p>
              Ingresa los datos del nuevo usuario
            </p>
          </div>

          <div className="form-grid">

            <div className="form-campo">
              <label htmlFor="nombre-completo-usuario">
                Nombre completo
              </label>

              <input
                id="nombre-completo-usuario"
                name="nombre_completo"
                type="text"
                placeholder="Ej. Juan Pérez"
                value={nombreCompleto}
                onChange={(e) =>
                  setNombreCompleto(filtrarSoloLetras(e.target.value))
                }
                required
              />
              {errores.nombre_completo && <span className="err">{errores.nombre_completo}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="correo-usuario">
                Correo
              </label>

              <input
                id="correo-usuario"
                name="correo"
                type="email"
                placeholder="Ej. usuario@correo.com"
                value={correo}
                onChange={(e) =>
                  setCorreo(e.target.value)
                }
                required
              />
              {errores.correo && <span className="err">{errores.correo}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="telefono-usuario">
                Teléfono
              </label>

              <input
                id="telefono-usuario"
                name="telefono"
                type="text"
                placeholder="Ej. 3001234567"
                value={telefono}
                onChange={(e) =>
                  setTelefono(filtrarSoloDigitos(e.target.value))
                }
              />
              {errores.telefono && <span className="err">{errores.telefono}</span>}
            </div>
            <div className="form-campo">
              <label htmlFor="rol-usuario">Rol</label>
              <select id="rol-usuario" name="rol" value={rol} onChange={(e) => setRol(e.target.value)} required>
                <option value="">Seleccionar rol</option>
                {roles.map((r) => (
                  <option key={r.id_rol} value={r.id_rol}>{r.nombre}</option>
                ))}
              </select>
              {errores.rol && <span className="err">{errores.rol}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="contrasena-usuario">Contraseña</label>
              <input
                id="contrasena-usuario"
                name="contrasena"
                type="password"
                placeholder="Mínimo 8 caracteres"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                autoComplete="new-password"
                required
              />
              {errores.contrasena && <span className="err">{errores.contrasena}</span>}
            </div>

          </div>

          {error && <div className="mensaje-error-usuario">{error}</div>}
        </section>

        <div className="form-acciones-usuario">

          <button
            type="button"
            className="btn-cancelar-usuario"
            onClick={() => navigate("/usuarios")}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="btn-guardar-usuario"
            disabled={enviando}
          >
            {enviando ? "Guardando..." : "Registrar usuario"}
          </button>

        </div>
      </form>
      </Modal>
    </>
  );
}