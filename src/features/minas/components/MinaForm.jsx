import { useEffect, useState } from "react";
import { validarFormulario } from "@/shared/utils/validaciones.js";
import { textoRepetidoEnLista } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { InterruptorEstado } from "@/shared/components/Tabla.jsx";
import { cargarDepartamentos, cargarMunicipios } from "@/shared/services/divipola.js";

const REGLAS = {
  nombre: { requerido: true, longitudMin: 3, longitudMax: 150 },
  departamento: { longitudMax: 80 },
  municipio: { longitudMax: 80 },
};

const limpiarEspacios = (v) => v.replace(/^\s+/, "").replace(/\s{2,}/g, " ");
const mismo = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Formulario de una mina (registrar o editar), con sus acopios en el mismo lugar.
 *  mina      la mina a editar (o nada para registrar)
 *  minas     todas las minas (para avisar en vivo si el nombre ya existe)
 *  acopios   todos los acopios (al editar se muestran los de esta mina)
 *  onGuardar (datos) => Promise<{ ok, error, campo, estado }>   (al registrar, datos.acopios lleva los acopios nuevos)
 *  onCrearAcopio(nombre) / onCambiarEstadoAcopio(id) / onEliminarAcopio(id)   solo al editar: actúan al instante sobre la mina
 */
export default function MinaForm({
  mina = null,
  minas = [],
  acopios = [],
  onGuardar,
  onCancelar,
  onCrearAcopio,
  onCambiarEstadoAcopio,
  onEliminarAcopio,
}) {
  const [formulario, setFormulario] = useState({
    nombre: mina?.nombre || "",
    departamento: mina?.departamento || "",
    municipio: mina?.municipio || "",
    estado: mina?.estado || "ACTIVO",
  });
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");

  // Acopios: al registrar se van armando en una lista; al editar son los reales de la mina.
  const [nuevos, setNuevos] = useState([]);
  const [nombreAcopio, setNombreAcopio] = useState("");
  const [errorAcopio, setErrorAcopio] = useState("");
  const [agregando, setAgregando] = useState(false);
  const suyos = mina ? acopios.filter((a) => a.id_mina === mina.id_mina) : [];

  const calcularErrores = (v) => {
    const e = validarFormulario(v, REGLAS);
    if (!e.nombre) {
      if (!/\p{L}/u.test(v.nombre)) e.nombre = "El nombre debe tener al menos una letra";
      else if (textoRepetidoEnLista(minas, { campo: "nombre", valor: v.nombre, campoId: "id_mina", idActual: mina?.id_mina })) {
        e.nombre = "Ya existe una mina con ese nombre";
      }
    }
    return e;
  };
  const { errores, alCambiar, validar, errorServidor } = useErroresVivo(formulario, calcularErrores);

  // Departamentos y municipios de Colombia (DIVIPOLA). Si no cargan, los campos quedan como texto libre.
  const [departamentos, setDepartamentos] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  useEffect(() => {
    let vigente = true;
    cargarDepartamentos().then((r) => vigente && setDepartamentos(r.departamentos.map((d) => d.nombre)));
    return () => { vigente = false; };
  }, []);
  useEffect(() => {
    let vigente = true;
    setMunicipios([]);
    if (formulario.departamento) cargarMunicipios(formulario.departamento).then((lista) => vigente && setMunicipios(lista));
    return () => { vigente = false; };
  }, [formulario.departamento]);

  // Al cambiar de departamento, el municipio anterior ya no corresponde.
  const cambiarDepartamento = (e) => {
    setErrorGeneral("");
    setFormulario((prev) => ({ ...prev, departamento: e.target.value, municipio: "" }));
  };

  // El valor guardado siempre aparece en la lista, aunque no esté en ella (datos escritos antes a mano).
  const conActual = (lista, actual) => (actual && !lista.includes(actual) ? [actual, ...lista] : lista);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setErrorGeneral("");
    setFormulario((prev) => ({ ...prev, [name]: name === "estado" ? value : limpiarEspacios(value) }));
  };

  // Revisa el nombre de un acopio antes de agregarlo (mínimo 3, con letras, sin repetir en esta mina).
  const errorDeAcopio = (texto) => {
    const nombre = texto.trim();
    if (nombre.length < 3) return "El nombre del acopio debe tener al menos 3 caracteres";
    if (nombre.length > 120) return "El nombre del acopio no puede superar 120 caracteres";
    if (!/\p{L}/u.test(nombre)) return "El nombre del acopio debe tener al menos una letra";
    if (nuevos.some((n) => mismo(n, nombre)) || suyos.some((a) => mismo(a.nombre, nombre))) {
      return "Esta mina ya tiene un acopio con ese nombre";
    }
    return "";
  };

  const cambiarNombreAcopio = (e) => {
    const valor = limpiarEspacios(e.target.value);
    setNombreAcopio(valor);
    setErrorAcopio(valor.trim() ? errorDeAcopio(valor) : "");
  };

  const agregarAcopio = async () => {
    const err = errorDeAcopio(nombreAcopio);
    if (err) {
      setErrorAcopio(err);
      return false;
    }
    if (mina) {
      setAgregando(true);
      const r = await onCrearAcopio(nombreAcopio.trim());
      setAgregando(false);
      if (!r.ok) {
        setErrorAcopio(r.error);
        return false;
      }
    } else {
      setNuevos((prev) => [...prev, nombreAcopio.trim()]);
    }
    setNombreAcopio("");
    setErrorAcopio("");
    return true;
  };

  const alTeclearAcopio = (e) => {
    if (e.key === "Enter") {
      e.preventDefault(); // Enter agrega el acopio, no envía el formulario
      agregarAcopio();
    }
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;
    if (Object.keys(validar()).length > 0) return;

    // Si dejó un acopio escrito sin agregar, se agrega (al registrar) o se avisa.
    let acopiosNuevos = nuevos;
    if (!mina && nombreAcopio.trim()) {
      const err = errorDeAcopio(nombreAcopio);
      if (err) {
        setErrorAcopio(err);
        return;
      }
      acopiosNuevos = [...nuevos, nombreAcopio.trim()];
    }

    setEnviando(true);
    const r = await onGuardar({
      nombre: formulario.nombre.trim(),
      departamento: formulario.departamento.trim(),
      municipio: formulario.municipio.trim(),
      ...(mina ? { estado: formulario.estado } : { acopios: acopiosNuevos }),
    });
    setEnviando(false);
    if (r && r.ok === false) {
      const campo = r.campo && r.campo in formulario ? r.campo : r.estado === 409 ? "nombre" : "";
      if (campo) errorServidor(campo, r.error);
      else setErrorGeneral(r.error);
    }
  };

  const quitarAcopio = async (a) => {
    if (!window.confirm(`¿Eliminar el acopio «${a.nombre}»? Esta acción no se puede deshacer.`)) return;
    const r = await onEliminarAcopio(a.id_acopio);
    if (!r.ok) setErrorAcopio(r.error);
  };

  return (
    <form className="usuario-form minas-form" onSubmit={manejarSubmit} onChange={alCambiar} onBlur={alCambiar} noValidate>
      <section className="form-seccion">
        <div className="form-grid">
          <div className="form-campo campo-ancho">
            <label htmlFor="mina-nombre">Nombre de la mina *</label>
            <input
              id="mina-nombre"
              name="nombre"
              type="text"
              placeholder="Ej. Mina Bolívar"
              value={formulario.nombre}
              onChange={manejarCambio}
              maxLength={150}
              autoFocus
            />
            {errores.nombre && <span className="err">{errores.nombre}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="mina-departamento">Departamento</label>
            {departamentos.length > 0 ? (
              <select id="mina-departamento" name="departamento" value={formulario.departamento} onChange={cambiarDepartamento}>
                <option value="">Sin departamento</option>
                {conActual(departamentos, formulario.departamento).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="mina-departamento"
                name="departamento"
                type="text"
                placeholder="Opcional. Ej. Bolívar"
                value={formulario.departamento}
                onChange={manejarCambio}
                maxLength={80}
              />
            )}
            {errores.departamento && <span className="err">{errores.departamento}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="mina-municipio">Municipio</label>
            {municipios.length > 0 ? (
              <select id="mina-municipio" name="municipio" value={formulario.municipio} onChange={manejarCambio}>
                <option value="">Sin municipio</option>
                {conActual(municipios, formulario.municipio).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="mina-municipio"
                name="municipio"
                type="text"
                placeholder={formulario.departamento ? "Opcional. Ej. Santa Rosa del Sur" : "Primero elige el departamento"}
                value={formulario.municipio}
                onChange={manejarCambio}
                maxLength={80}
              />
            )}
            {errores.municipio && <span className="err">{errores.municipio}</span>}
          </div>

          {mina && (
            <div className="form-campo">
              <label htmlFor="mina-estado">Estado</label>
              <select id="mina-estado" name="estado" value={formulario.estado} onChange={manejarCambio}>
                <option value="ACTIVO">Activo</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
            </div>
          )}
        </div>

        {mina && formulario.estado === "INACTIVO" && (
          <p className="nota-insumo-automatico">Una mina inactiva deja de salir en los formularios de compras, pedidos, ventas e insumos.</p>
        )}
      </section>

      <section className="form-seccion">
        <div className="form-seccion-titulo minas-acopios-encabezado">
          <h2>Acopios de esta mina</h2>
          <p>{mina ? "Agrega, activa, inactiva o elimina los acopios de la mina." : "Opcional: puedes agregar los acopios ahora o después."}</p>
        </div>

        <div className="minas-acopio-agregar">
          <div className="form-campo minas-acopio-campo">
            <label htmlFor="mina-acopio-nuevo">Nombre del acopio</label>
            <input
              id="mina-acopio-nuevo"
              type="text"
              placeholder="Ej. Acopio Bolívar"
              value={nombreAcopio}
              onChange={cambiarNombreAcopio}
              onKeyDown={alTeclearAcopio}
              maxLength={120}
            />
            {errorAcopio && <span className="err">{errorAcopio}</span>}
          </div>
          <button type="button" className="btn-agregar-acopio" onClick={agregarAcopio} disabled={agregando || !nombreAcopio.trim()}>
            {agregando ? "Agregando..." : "+ Agregar acopio"}
          </button>
        </div>

        <ul className="minas-acopio-lista">
          {mina
            ? suyos.map((a) => (
                <li key={a.id_acopio} className={a.estado === "INACTIVO" ? "inactivo" : ""}>
                  <span className="minas-acopio-nombre">{a.nombre}</span>
                  <InterruptorEstado
                    activo={a.estado === "ACTIVO"}
                    nombre={a.nombre}
                    onCambiar={async () => {
                      const r = await onCambiarEstadoAcopio(a.id_acopio);
                      if (!r.ok) setErrorAcopio(r.error);
                    }}
                  />
                  <button type="button" className="minas-acopio-quitar" title="Eliminar acopio" aria-label={`Eliminar ${a.nombre}`} onClick={() => quitarAcopio(a)}>
                    ×
                  </button>
                </li>
              ))
            : nuevos.map((n, i) => (
                <li key={`${n}-${i}`}>
                  <span className="minas-acopio-nombre">{n}</span>
                  <button
                    type="button"
                    className="minas-acopio-quitar"
                    title="Quitar"
                    aria-label={`Quitar ${n}`}
                    onClick={() => setNuevos((prev) => prev.filter((_, j) => j !== i))}
                  >
                    ×
                  </button>
                </li>
              ))}
          {(mina ? suyos.length === 0 : nuevos.length === 0) && <li className="minas-acopio-vacio">Todavía no tiene acopios.</li>}
        </ul>

        {errorGeneral && <div className="mensaje-error-usuario">{errorGeneral}</div>}
      </section>

      <div className="form-acciones-usuario">
        <button type="button" className="btn-cancelar-usuario" onClick={onCancelar}>
          {mina ? "Cerrar" : "Cancelar"}
        </button>
        <button type="submit" className="btn-guardar-usuario" disabled={enviando}>
          {enviando ? "Guardando..." : mina ? "Guardar cambios" : "Registrar mina"}
        </button>
      </div>
    </form>
  );
}
