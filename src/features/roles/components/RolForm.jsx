import { useEffect, useState } from "react";
import { filtrarSoloLetras, validarCampo } from "@/shared/utils/validaciones.js";
import { ACCIONES, MODULOS, accionesDeModulo, clavePermiso } from "@/shared/services/permisos.js";
import { textoRepetidoEnLista } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { useListaValidacion } from "@/shared/hooks/useListaValidacion.js";

// Quitar "Ver" de un módulo quita también el resto de privilegios de ese módulo;
// marcar cualquier privilegio activa "Ver" (no se puede editar lo que no se puede ver).
function alternar(permisos, modulo, accion) {
  const clave = clavePermiso(modulo, accion);
  const tiene = permisos.includes(clave);
  if (accion === "ver" && tiene) {
    return permisos.filter((p) => !p.startsWith(`${modulo}.`));
  }
  if (tiene) return permisos.filter((p) => p !== clave);
  const nuevos = [clave];
  if (accion !== "ver") nuevos.push(clavePermiso(modulo, "ver"));
  return [...new Set([...permisos, ...nuevos])];
}

export default function RolForm({
  modo = "registrar",
  datosIniciales = {},
  onGuardar,
  onCancelar,
  soloLectura = false,
  error: errorExterno = "",
}) {
  // Rol de sistema (Administrador): acceso total, solo se consulta.
  const bloqueado = soloLectura || Boolean(datosIniciales.sistema);

  const [nombre, setNombre] = useState(datosIniciales.nombre || "");
  const [descripcion, setDescripcion] = useState(datosIniciales.descripcion || "");
  const [permisos, setPermisos] = useState(datosIniciales.permisos || []);
  const [error, setError] = useState("");

  // Roles ya registrados: para avisar EN VIVO si el nombre ya existe.
  const roles = useListaValidacion("/roles");

  const calcularErrores = (v) => {
    const e = {};
    const msg = validarCampo(v.nombre, { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 80 });
    if (msg) e.nombre = msg;
    else if (textoRepetidoEnLista(roles, { campo: "nombre", valor: v.nombre, campoId: "id_rol", idActual: datosIniciales.id_rol })) {
      e.nombre = "Ya existe un rol con ese nombre";
    }
    if (!v.permisos.some((p) => p.endsWith(".ver") && !p.startsWith("datos."))) {
      e.permisos = "Selecciona al menos un módulo que el rol pueda ver";
    }
    return e;
  };

  const { errores, alCambiar, validar, errorServidor } = useErroresVivo({ nombre, permisos }, calcularErrores);

  // El servidor puede rechazar el nombre (409) justo antes de guardar: se muestra junto al campo.
  useEffect(() => {
    if (errorExterno && /nombre/i.test(errorExterno)) errorServidor("nombre", errorExterno);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorExterno]);

  const tiene = (clave) => permisos.includes(clave);

  const alternarPermiso = (modulo, accion) => {
    if (bloqueado) return;
    setPermisos((actuales) => alternar(actuales, modulo, accion));
  };

  const moduloPorId = (id) => MODULOS.find((m) => m.id === id);

  const moduloCompleto = (modulo) =>
    accionesDeModulo(moduloPorId(modulo)).every((a) => tiene(clavePermiso(modulo, a.id)));

  const alternarModulo = (modulo) => {
    if (bloqueado) return;
    setPermisos((actuales) => {
      const sinModulo = actuales.filter((p) => !p.startsWith(`${modulo}.`));
      return moduloCompleto(modulo)
        ? sinModulo
        : [...sinModulo, ...accionesDeModulo(moduloPorId(modulo)).map((a) => clavePermiso(modulo, a.id))];
    });
  };

  const manejarSubmit = (e) => {
    e.preventDefault();

    const todos = validar();
    if (todos.nombre || todos.permisos) {
      setError(todos.permisos && !todos.nombre ? todos.permisos : "");
      return;
    }
    setError("");

    onGuardar({
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      permisos,
    });
  };

  const grupos = [...new Set(MODULOS.map((m) => m.grupo))];

  return (
    <form className="rol-form" onSubmit={manejarSubmit} onChange={alCambiar} onBlur={alCambiar}>
      <section className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Información del rol</h2>
          <p>Nombre y descripción del rol</p>
        </div>

        <div className="form-grid">
          <div className="form-campo">
            <label htmlFor="nombre-rol">Nombre del rol</label>
            <input
              id="nombre-rol"
              name="nombre"
              type="text"
              placeholder="Ej. Auditor"
              value={nombre}
              maxLength={80}
              onChange={(e) => setNombre(filtrarSoloLetras(e.target.value))}
              disabled={bloqueado}
              required
            />
            {errores.nombre && <span className="err">{errores.nombre}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="descripcion-rol">Descripción</label>
            <input
              id="descripcion-rol"
              type="text"
              placeholder="Ej. Consulta documentos del sistema"
              value={descripcion}
              maxLength={255}
              onChange={(e) => setDescripcion(e.target.value)}
              disabled={bloqueado}
            />
          </div>
        </div>
      </section>

      {/* PERMISOS: qué puede hacer el rol en cada módulo */}
      <section className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Permisos y privilegios por módulo</h2>
          <p>
            Define qué puede hacer el rol en el sistema. Para poder registrar, editar, eliminar o
            descargar en un módulo, primero debe poder verlo.
          </p>
        </div>

        <div className="permisos-tabla-scroll">
          <table className="permisos-tabla">
            <thead>
              <tr>
                <th>Módulo</th>
                {ACCIONES.map((a) => (
                  <th key={a.id} title={a.ayuda}>{a.etiqueta}</th>
                ))}
                <th>Todo</th>
              </tr>
            </thead>
            <tbody>
              {grupos.map((grupo) => (
                <FilasGrupo
                  key={grupo}
                  grupo={grupo}
                  modulos={MODULOS.filter((m) => m.grupo === grupo)}
                  tiene={tiene}
                  alternarPermiso={alternarPermiso}
                  alternarModulo={alternarModulo}
                  moduloCompleto={moduloCompleto}
                  bloqueado={bloqueado}
                />
              ))}
            </tbody>
          </table>
        </div>

        {(error || errorExterno) && <div className="mensaje-error-rol">{error || errorExterno}</div>}

        {datosIniciales.sistema && (
          <div className="mensaje-info-rol">
            El rol Administrador tiene acceso total al sistema y no se puede modificar.
          </div>
        )}
      </section>

      <div className="form-acciones-rol">
        <button type="button" className="btn-cancelar-rol" onClick={onCancelar}>
          {soloLectura ? "Volver" : "Cancelar"}
        </button>

        {!soloLectura && !datosIniciales.sistema && (
          <button type="submit" className="btn-guardar-rol">
            {modo === "editar" ? "Guardar cambios" : "Registrar rol"}
          </button>
        )}
      </div>
    </form>
  );
}

function FilasGrupo({ grupo, modulos, tiene, alternarPermiso, alternarModulo, moduloCompleto, bloqueado }) {
  return (
    <>
      <tr className="permisos-grupo">
        <td colSpan={ACCIONES.length + 2}>{grupo}</td>
      </tr>
      {modulos.map((m) => (
        <tr key={m.id}>
          <td className="permisos-modulo">{m.nombre}</td>
          {ACCIONES.map((a) => (
            <td key={a.id}>
              {accionesDeModulo(m).some((x) => x.id === a.id) ? (
                <input
                  type="checkbox"
                  aria-label={`${a.etiqueta} en ${m.nombre}`}
                  checked={tiene(clavePermiso(m.id, a.id))}
                  onChange={() => alternarPermiso(m.id, a.id)}
                  disabled={bloqueado}
                />
              ) : (
                <span className="permisos-na">—</span>
              )}
            </td>
          ))}
          <td>
            <input
              type="checkbox"
              aria-label={`Todos los privilegios en ${m.nombre}`}
              checked={moduloCompleto(m.id)}
              onChange={() => alternarModulo(m.id)}
              disabled={bloqueado}
            />
          </td>
        </tr>
      ))}
    </>
  );
}
