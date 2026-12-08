import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { actualizarUsuario, obtenerUsuario } from "@/shared/services/auth.js";
import { listarRoles } from "@/shared/services/permisos.js";
import { ultimaRespuesta } from "@/shared/services/api.js";
import { registroEnCache, useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";
import { filtrarSoloDigitos, filtrarSoloLetras, validarCampo } from "@/shared/utils/validaciones.js";
import { textoRepetidoEnLista } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { useListaValidacion } from "@/shared/hooks/useListaValidacion.js";

export default function EditarUsuario() {
  const navigate = useNavigate();
  const { id } = useParams();

  // undefined = cargando, null = no existe. Si la lista ya se cargó, el formulario sale lleno al instante;
  // refrescar:false para no pisar lo que la persona ya esté escribiendo.
  const usuario = useRegistroRapido({ ruta: "/usuarios", idCampo: "id_usuario", id, obtener: obtenerUsuario, refrescar: false });
  const inicial = registroEnCache("/usuarios", "id_usuario", id);
  const llenado = useRef(Boolean(inicial));

  // Los roles ya vistos en la lista de roles se usan de una vez; la lista completa se actualiza por detrás.
  const [roles, setRoles] = useState(() => ultimaRespuesta("/roles") || []);
  const [nombreCompleto, setNombreCompleto] = useState(inicial?.nombre_completo || "");
  const [correo, setCorreo] = useState(inicial?.correo || "");
  const [telefono, setTelefono] = useState(inicial?.telefono || "");
  const [rol, setRol] = useState(inicial?.id_rol ? String(inicial.id_rol) : "");
  const [estado, setEstado] = useState(inicial?.estado || "ACTIVO");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    listarRoles().then((r) => {
      if (activo && r.ok) setRoles(r.datos);
    });
    return () => {
      activo = false;
    };
  }, []);

  // Sin lista previa (por ejemplo, al entrar directo por la dirección) el formulario se llena cuando llega el usuario.
  useEffect(() => {
    if (!usuario) return;
    // Los usuarios con rol Administrador son de solo consulta: si llegan por la dirección, se les lleva a consultar.
    if (usuario.protegido) {
      navigate(`/usuarios/consultar/${id}`, { replace: true });
      return;
    }
    if (llenado.current) return;
    llenado.current = true;
    setNombreCompleto(usuario.nombre_completo || "");
    setCorreo(usuario.correo || "");
    setTelefono(usuario.telefono || "");
    setRol(usuario.id_rol ? String(usuario.id_rol) : "");
    setEstado(usuario.estado || "ACTIVO");
  }, [usuario]);

  // Usuarios ya registrados: para avisar EN VIVO si el correo ya lo tiene otra persona.
  const usuarios = useListaValidacion("/usuarios");

  // Todas las reglas en un solo lugar: se revisan mientras se escribe y otra vez al guardar.
  const calcularErrores = (v) => {
    const e = {};
    const errNombre = validarCampo(v.nombre_completo, { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 150 });
    if (errNombre) e.nombre_completo = errNombre;
    const errCorreo = validarCampo(v.correo, { requerido: true, tipo: "email", longitudMax: 150 });
    if (errCorreo) e.correo = errCorreo;
    else if (textoRepetidoEnLista(usuarios, { campo: "correo", valor: v.correo, campoId: "id_usuario", idActual: id })) {
      e.correo = "Este correo ya está registrado";
    }
    const errTelefono = validarCampo(v.telefono, { soloDigitos: true, telefono: true });
    if (errTelefono) e.telefono = errTelefono;
    if (!v.rol) e.rol = "Seleccione el rol";
    return e;
  };

  const { errores, alCambiar, validar, errorServidor } = useErroresVivo(
    { nombre_completo: nombreCompleto, correo, telefono, rol, estado },
    calcularErrores
  );

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (Object.keys(validar()).length > 0) return;

    setEnviando(true);
    const r = await actualizarUsuario(Number(id), {
      nombre_completo: nombreCompleto.trim(),
      correo: correo.trim(),
      telefono: telefono.trim(),
      id_rol: Number(rol),
      estado,
    });
    setEnviando(false);

    if (!r.ok) {
      if (r.estado === 409 || r.campo === "correo") errorServidor("correo", r.error);
      else setError(r.error);
      return;
    }

    navigate("/usuarios");
  };

  if (usuario === undefined) {
    return (
      <div className="usuarios-page">
        <div className="sin-usuarios"><h3>Cargando usuario...</h3></div>
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="usuarios-page">

        <div className="sin-usuarios">
          <h3>Usuario no encontrado</h3>

          <p>
            El usuario que deseas editar no existe.
          </p>
        </div>

        <div className="consulta-acciones-usuario">
          <button
            type="button"
            className="btn-volver-usuario"
            onClick={() => navigate("/usuarios")}
          >
            Volver
          </button>
        </div>

      </div>
    );
  }

  // Un Administrador no se edita: el efecto de arriba ya lo está llevando a consultar.
  if (usuario.protegido) return null;

  return (
    <div className="usuarios-page">

      <div className="usuarios-header">
        <div>
          <h1>Editar usuario</h1>
        </div>

        <button
          type="button"
          className="btn-volver-usuario"
          onClick={() => navigate("/usuarios")}
        >
          Volver
        </button>
      </div>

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
              Modifica los datos registrados del usuario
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
                  <option key={r.id_rol} value={r.id_rol}>
                    {r.nombre}{r.estado === "INACTIVO" ? " (inactivo)" : ""}
                  </option>
                ))}
              </select>
              {errores.rol && <span className="err">{errores.rol}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="estado-usuario">
                Estado
              </label>

              <select
                id="estado-usuario"
                value={estado}
                onChange={(e) =>
                  setEstado(e.target.value)
                }
                required
              >
                <option value="ACTIVO">
                  Activo
                </option>

                <option value="INACTIVO">
                  Inactivo
                </option>
              </select>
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
          >
            Guardar cambios
          </button>

        </div>
      </form>
    </div>
  );
}