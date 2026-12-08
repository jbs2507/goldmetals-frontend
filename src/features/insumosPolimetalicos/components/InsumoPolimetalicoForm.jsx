import { useState } from "react";
import { createPortal } from "react-dom";
import { comprasDisponibles } from "@/features/insumos/services/insumosVinculos.js";
import { hoyISO, validarCampo } from "@/shared/utils/validaciones.js";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { crearAcopio, crearMina } from "@/shared/services/inventario.js";
import { mismoTexto } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { useListaValidacion } from "@/shared/hooks/useListaValidacion.js";

// Nombre con el que se guardan todos los ingresos de material polimetálico (el formulario ya no lo pide).
const NOMBRE_POLIMETALICO = "Arena polimetálica";

export default function InsumoPolimetalicoForm({
  modo = "registrar",
  datosIniciales = {},
  onGuardar,
  onCancelar,
}) {
  // El nombre ya no se pide: todo lo que se registra aquí es arena polimetálica (al editar se conserva el que tenía).
  const nombre = datosIniciales.nombre || NOMBRE_POLIMETALICO;

  const [cantidad, setCantidad] = useState(
    datosIniciales.cantidad ?? ""
  );

  // Mina y acopio se guardan por su id (vienen de la base de datos).
  const [mina, setMina] = useState(
    datosIniciales.id_mina ? String(datosIniciales.id_mina) : ""
  );

  const [acopio, setAcopio] = useState(
    datosIniciales.id_acopio ? String(datosIniciales.id_acopio) : ""
  );

  // Minas con sus acopios (el acopio depende de la mina elegida). Se pueden agregar nuevos desde aquí.
  const { lista: minasApi, recargar: recargarMinas } = useListaApi("/catalogos/minas");
  const [agregando, setAgregando] = useState(null); // "mina" | "acopio" | null
  const [nombreNuevo, setNombreNuevo] = useState("");
  const [errorNuevo, setErrorNuevo] = useState("");
  const [guardandoNuevo, setGuardandoNuevo] = useState(false);

  const minaElegida = minasApi.find((m) => String(m.id_mina) === mina);
  const minas = minasApi.filter((m) => m.estado === "ACTIVO" || String(m.id_mina) === mina);
  const acopios = (minaElegida ? minaElegida.acopios : []).filter(
    (a) => a.estado === "ACTIVO" || String(a.id_acopio) === acopio
  );

  const AGREGAR = "__AGREGAR__";

  const cambiarMina = (valor) => {
    // La opción "+ Agregar mina" de la lista abre la ventana para crear una nueva.
    if (valor === AGREGAR) {
      abrirNuevo("mina");
      return;
    }
    setMina(valor);
    // El acopio elegido solo es válido si pertenece a la nueva mina.
    const nueva = minasApi.find((m) => String(m.id_mina) === valor);
    if (!nueva || !nueva.acopios.some((a) => String(a.id_acopio) === acopio)) setAcopio("");
  };

  const cambiarAcopio = (valor) => {
    if (valor === AGREGAR) {
      abrirNuevo("acopio");
      return;
    }
    setAcopio(valor);
  };

  const abrirNuevo = (tipo) => {
    setAgregando(tipo);
    setNombreNuevo("");
    setErrorNuevo("");
  };

  const cancelarNuevo = () => {
    setAgregando(null);
    setNombreNuevo("");
    setErrorNuevo("");
  };

  // La mina o el acopio nuevo se guarda en la base de datos y queda elegido.
  const confirmarNuevo = async () => {
    if (guardandoNuevo) return;
    setGuardandoNuevo(true);
    const r =
      agregando === "mina"
        ? await crearMina({ nombre: nombreNuevo })
        : await crearAcopio({ id_mina: Number(mina), nombre: nombreNuevo });
    setGuardandoNuevo(false);
    if (!r.ok) {
      setErrorNuevo(r.error);
      return;
    }
    await recargarMinas();
    if (agregando === "mina") {
      setMina(String(r.datos.id_mina));
      setAcopio("");
    } else {
      setAcopio(String(r.datos.id_acopio));
    }
    cancelarNuevo();
  };

  // Ventana para escribir el nombre de la nueva mina o acopio. Va en un portal (fuera del
  // formulario) para que la tecla Enter no envíe el formulario de insumo.
  const ventanaNueva =
    agregando &&
    createPortal(
      <div className="venta-modal-backdrop" role="presentation" onMouseDown={cancelarNuevo}>
        <div
          className="venta-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-origen-titulo"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="venta-modal-header">
            <div>
              <h3 id="modal-origen-titulo">{agregando === "mina" ? "Agregar mina" : "Agregar acopio"}</h3>
              <p>
                {agregando === "mina"
                  ? "Escribe el nombre de la nueva mina."
                  : `Escribe el nombre del nuevo acopio de ${minaElegida ? minaElegida.nombre : "la mina"}.`}
              </p>
            </div>
            <button type="button" className="venta-modal-cerrar" onClick={cancelarNuevo} aria-label="Cerrar">
              ×
            </button>
          </div>
          <input
            type="text"
            autoFocus
            value={nombreNuevo}
            onChange={(e) => {
              setNombreNuevo(e.target.value);
              setErrorNuevo("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                confirmarNuevo();
              }
              if (e.key === "Escape") cancelarNuevo();
            }}
            placeholder={agregando === "mina" ? "Ej. Mina Antioquia" : "Ej. Acopio Medellín"}
          />
          {errorNuevo && <span className="err">{errorNuevo}</span>}
          <div className="venta-modal-acciones">
            <button type="button" className="btn-cancelar-venta" onClick={cancelarNuevo}>
              Cancelar
            </button>
            <button type="button" className="btn-guardar-venta" onClick={confirmarNuevo} disabled={guardandoNuevo}>
              {guardandoNuevo ? "Guardando..." : agregando === "mina" ? "Agregar mina" : "Agregar acopio"}
            </button>
          </div>
        </div>
      </div>,
      document.body
    );

  const [fechaIngreso, setFechaIngreso] = useState(
    datosIniciales.fecha_ingreso || ""
  );

  // La compra es opcional: el material entra a mano; si vino de una compra, se puede asociar.
  const [compraAsociada, setCompraAsociada] = useState(
    datosIniciales.id_compra ? String(datosIniciales.id_compra) : ""
  );

  // Fecha local (toISOString usa UTC y en Colombia adelanta el día desde las 7 p. m.).
  const hoy = hoyISO();

  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Insumos ya existentes: si el material está inactivo no se le pueden registrar ingresos (se avisa EN VIVO).
  const insumos = useListaValidacion("/insumos");

  // Todas las reglas en un solo lugar: se revisan mientras se escribe y otra vez al guardar.
  const calcularErrores = (v) => {
    const e = {};
    const existente = insumos.find((i) => i.tipo_insumo === "POLIMETALICO" && mismoTexto(i.nombre, v.nombre));
    if (existente && existente.estado !== "ACTIVO") {
      e.nombre = `El material "${existente.nombre}" está inactivo: actívalo en Insumos`;
    }
    const errCantidad = validarCampo(String(v.cantidad), { requerido: true, tipo: "number", decimales: 6 });
    if (errCantidad) e.cantidad = errCantidad;
    if (!v.mina) e.mina = "La mina de origen es obligatoria.";
    if (!v.acopio) e.acopio = "El acopio es obligatorio.";
    if (!v.fecha_ingreso) e.fecha_ingreso = "La fecha de ingreso es obligatoria.";
    else if (v.fecha_ingreso > hoy) e.fecha_ingreso = "La fecha de ingreso no puede ser posterior a hoy.";
    return e;
  };

  const { errores, alCambiar, validar, errorServidor } = useErroresVivo(
    { nombre, cantidad, mina, acopio, fecha_ingreso: fechaIngreso },
    calcularErrores
  );

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;
    setError("");

    if (Object.keys(validar()).length > 0) return;

    // onGuardar guarda en la base de datos y devuelve { ok, error }: si falló, el mensaje se muestra aquí.
    setEnviando(true);
    const r = await onGuardar({
      nombre: nombre.trim(),
      cantidad: Number(cantidad),
      id_mina: Number(mina),
      id_acopio: Number(acopio),
      fecha_ingreso: fechaIngreso,
      id_compra: compraAsociada ? Number(compraAsociada) : null,
    });
    setEnviando(false);
    if (r && r.ok === false) {
      if (r.campo === "nombre") errorServidor("nombre", r.error);
      else setError(r.error);
    }
  };

  return (
    <form
      className="insumo-polimetalico-form"
      onSubmit={manejarSubmit}
      onChange={alCambiar}
      onBlur={alCambiar}
    >
      {ventanaNueva}
      <section className="form-seccion">

        <div className="form-seccion-titulo">
          <h2>Información del insumo</h2>

          <p>
            Ingresa los datos correspondientes al material polimetálico
          </p>
        </div>

        <div className="form-grid">

          {/* CANTIDAD */}
          <div className="form-campo">
            <label htmlFor="cantidad-insumo-polimetalico">
              Cantidad
            </label>

            <input
              id="cantidad-insumo-polimetalico"
              name="cantidad"
              type="number"
              min="0.000001"
              step="0.000001"
              placeholder="Ej. 500"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
            {errores.cantidad && <span className="err">{errores.cantidad}</span>}
          </div>

          {/* UNIDAD DE MEDIDA (los materiales polimetálicos siempre se registran en gramos por tonelada) */}
          <div className="form-campo">
            <label htmlFor="unidad-insumo-polimetalico">
              Unidad de medida
            </label>
            <input
              id="unidad-insumo-polimetalico"
              type="text"
              value="Gramos por tonelada (g/t)"
              disabled
            />
          </div>

          {/* MINA DE ORIGEN */}
          <div className="form-campo">
            <label htmlFor="mina-insumo-polimetalico">
              Mina de origen
            </label>

            <select
              id="mina-insumo-polimetalico"
              name="mina"
              value={mina}
              onChange={(e) => cambiarMina(e.target.value)}
            >
              <option value="">
                Seleccionar mina
              </option>

              {minas.map((m) => (
                <option key={m.id_mina} value={m.id_mina}>
                  {m.nombre}
                </option>
              ))}

              <option value={AGREGAR}>+ Agregar mina</option>
            </select>
            {errores.mina && <span className="err">{errores.mina}</span>}
          </div>

          {/* ACOPIO (solo los de la mina seleccionada) */}
          <div className="form-campo">
            <label htmlFor="acopio-insumo-polimetalico">
              Acopio
            </label>

            <select
              id="acopio-insumo-polimetalico"
              name="acopio"
              value={acopio}
              onChange={(e) => cambiarAcopio(e.target.value)}
              disabled={!mina}
            >
              <option value="">
                {mina ? "Seleccionar acopio" : "Primero selecciona la mina"}
              </option>

              {acopios.map((a) => (
                <option key={a.id_acopio} value={a.id_acopio}>
                  {a.nombre}
                </option>
              ))}

              {mina && <option value={AGREGAR}>+ Agregar acopio</option>}
            </select>
            {errores.acopio && <span className="err">{errores.acopio}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="fecha-ingreso-insumo-polimetalico">Fecha de ingreso</label>
            <input
              id="fecha-ingreso-insumo-polimetalico"
              name="fecha_ingreso"
              type="date"
              max={hoy}
              value={fechaIngreso}
              onChange={(e) => setFechaIngreso(e.target.value)}
            />
            {errores.fecha_ingreso && <span className="err">{errores.fecha_ingreso}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="compra-insumo-polimetalico">Compra asociada (opcional)</label>
            <select
              id="compra-insumo-polimetalico"
              value={compraAsociada}
              onChange={(e) => setCompraAsociada(e.target.value)}
            >
              <option value="">Sin compra (ingreso manual)</option>
              {comprasDisponibles().map((c) => (
                <option key={c.id} value={c.id}>
                  {`Compra #${c.id} · ${c.proveedor}`}
                </option>
              ))}
            </select>
          </div>

          {/* La salida del material (venta asociada) no se registra aquí: la crea el módulo de Ventas. */}
        </div>

        {/* MENSAJE DE ERROR */}
        {(error || errores.nombre) && (
          <div className="mensaje-error-insumo-polimetalico">
            {error || errores.nombre}
          </div>
        )}

      </section>

      {/* BOTONES */}
      <div className="form-acciones-insumo-polimetalico">

        <button
          type="button"
          className="btn-cancelar-insumo-polimetalico"
          onClick={onCancelar}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className="btn-guardar-insumo-polimetalico"
          disabled={enviando}
        >
          {enviando
            ? "Guardando..."
            : modo === "editar"
            ? "Guardar cambios"
            : "Registrar insumo"}
        </button>

      </div>
    </form>
  );
}
