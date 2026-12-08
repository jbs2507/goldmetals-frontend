import { useState } from "react";
import { validarFormulario } from "@/shared/utils/validaciones.js";
import { textoRepetidoEnLista } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";

const REGLAS = {
  id_mina: { requerido: true },
  nombre: { requerido: true, longitudMin: 3, longitudMax: 120 },
  direccion: { longitudMax: 255 },
};

/**
 * Formulario de un acopio (registrar o editar). Cada acopio pertenece a una mina.
 *  acopio        el acopio a editar (o nada para registrar)
 *  minas         las minas para elegir (solo las activas, más la actual del acopio)
 *  acopios       todos los acopios (para avisar en vivo si la mina ya tiene uno con ese nombre)
 *  idMinaInicial mina que viene elegida al registrar (por ejemplo, la que se está viendo)
 *  onGuardar     (datos) => Promise<{ ok, error, campo, estado }>
 */
export default function AcopioForm({ acopio = null, minas = [], acopios = [], idMinaInicial = "", onGuardar, onCancelar }) {
  const [formulario, setFormulario] = useState({
    id_mina: String(acopio?.id_mina ?? idMinaInicial ?? ""),
    nombre: acopio?.nombre || "",
    direccion: acopio?.direccion || "",
    estado: acopio?.estado || "ACTIVO",
  });
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");

  const opcionesMina = minas.filter((m) => m.estado === "ACTIVO" || String(m.id_mina) === String(acopio?.id_mina));

  const calcularErrores = (v) => {
    const e = validarFormulario(v, REGLAS);
    if (e.id_mina) e.id_mina = "Selecciona la mina del acopio";
    if (!e.nombre) {
      if (!/\p{L}/u.test(v.nombre)) e.nombre = "El nombre debe tener al menos una letra";
      else if (
        !e.id_mina &&
        textoRepetidoEnLista(
          acopios.filter((a) => String(a.id_mina) === String(v.id_mina)),
          { campo: "nombre", valor: v.nombre, campoId: "id_acopio", idActual: acopio?.id_acopio }
        )
      ) {
        e.nombre = "Esa mina ya tiene un acopio con ese nombre";
      }
    }
    return e;
  };
  const { errores, alCambiar, validar, errorServidor } = useErroresVivo(formulario, calcularErrores);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setErrorGeneral("");
    setFormulario((prev) => ({
      ...prev,
      [name]: name === "id_mina" || name === "estado" ? value : value.replace(/^\s+/, "").replace(/\s{2,}/g, " "),
    }));
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;
    if (Object.keys(validar()).length > 0) return;

    setEnviando(true);
    const r = await onGuardar({
      id_mina: Number(formulario.id_mina),
      nombre: formulario.nombre.trim(),
      direccion: formulario.direccion.trim(),
      ...(acopio ? { estado: formulario.estado } : {}),
    });
    setEnviando(false);
    if (r && r.ok === false) {
      const campo = r.campo && r.campo in formulario ? r.campo : r.estado === 409 ? "nombre" : "";
      if (campo) errorServidor(campo, r.error);
      else setErrorGeneral(r.error);
    }
  };

  return (
    <form className="usuario-form" onSubmit={manejarSubmit} onChange={alCambiar} onBlur={alCambiar} noValidate>
      <section className="form-seccion">
        <div className="form-grid">
          <div className="form-campo">
            <label htmlFor="acopio-mina">Mina *</label>
            <select id="acopio-mina" name="id_mina" value={formulario.id_mina} onChange={manejarCambio}>
              <option value="">Seleccionar mina</option>
              {opcionesMina.map((m) => (
                <option key={m.id_mina} value={m.id_mina}>
                  {m.nombre}
                  {m.estado === "INACTIVO" ? " (inactiva)" : ""}
                </option>
              ))}
            </select>
            {errores.id_mina && <span className="err">{errores.id_mina}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="acopio-nombre">Nombre del acopio *</label>
            <input
              id="acopio-nombre"
              name="nombre"
              type="text"
              placeholder="Ej. Acopio Bolívar"
              value={formulario.nombre}
              onChange={manejarCambio}
              maxLength={120}
              autoFocus
            />
            {errores.nombre && <span className="err">{errores.nombre}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="acopio-direccion">Dirección</label>
            <input
              id="acopio-direccion"
              name="direccion"
              type="text"
              placeholder="Opcional"
              value={formulario.direccion}
              onChange={manejarCambio}
              maxLength={255}
            />
            {errores.direccion && <span className="err">{errores.direccion}</span>}
          </div>

          {acopio && (
            <div className="form-campo">
              <label htmlFor="acopio-estado">Estado</label>
              <select id="acopio-estado" name="estado" value={formulario.estado} onChange={manejarCambio}>
                <option value="ACTIVO">Activo</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
            </div>
          )}
        </div>

        {acopio && formulario.estado === "INACTIVO" && (
          <p className="nota-insumo-automatico">Un acopio inactivo deja de salir en los formularios de compras, pedidos, ventas e insumos.</p>
        )}
        {errorGeneral && <div className="mensaje-error-usuario">{errorGeneral}</div>}
      </section>

      <div className="form-acciones-usuario">
        <button type="button" className="btn-cancelar-usuario" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn-guardar-usuario" disabled={enviando}>
          {enviando ? "Guardando..." : acopio ? "Guardar cambios" : "Registrar acopio"}
        </button>
      </div>
    </form>
  );
}
