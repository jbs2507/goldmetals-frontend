import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DatosProduccion from "@/features/produccion/components/DatosProduccion.jsx";
import HistorialProduccion from "@/features/produccion/components/HistorialProduccion.jsx";
import SelectorBuscable from "@/shared/components/SelectorBuscable.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { hoyISO } from "@/shared/utils/validaciones.js";
import {
  cambiarEstadoProduccion,
  codigoProduccion,
  estadosSiguientesProduccion,
  etiquetaEstadoProduccion,
} from "@/features/produccion/services/produccion.js";

// La producción no se edita a mano: nace del pedido. Aquí solo se avanza su estado:
// PENDIENTE -> EN PROCESO -> FINALIZADA.
// - Al pasar a EN PROCESO se elige el empleado encargado. Un empleado solo puede estar a cargo de una producción en proceso a la vez:
//   los que ya están ocupados salen deshabilitados y vuelven a estar disponibles cuando esa producción se finaliza o se anula.
// - Al finalizar, la cantidad producida la pone el sistema (es la cantidad del pedido), lo producido entra al inventario y, si era la
//   última orden del pedido, el pedido pasa solo a LISTO.
const MAX_OBSERVACIONES = 255;

const EditarProduccion = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const { lista: producciones, cargando } = useListaApi("/produccion");
  const { lista: empleados } = useListaApi("/empleados");
  const produccion = producciones.find((p) => p.id_orden_produccion === Number(id));

  const [nuevoEstado, setNuevoEstado] = useState("");
  const [fecha, setFecha] = useState(hoyISO());
  const [empleado, setEmpleado] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (!produccion && cargando) return <div className="produccion-page" />;

  if (!produccion) {
    return (
      <div className="produccion-page">
        <div className="sin-producciones">
          <h3>Producción no encontrada</h3>
          <p>No fue posible encontrar la información solicitada.</p>
          <button type="button" className="btn-volver-produccion" onClick={() => navigate("/produccion")}>
            ← Volver
          </button>
        </div>
      </div>
    );
  }

  // Empleados ocupados: los que están a cargo de otra producción que sigue en proceso.
  const ocupados = new Map(
    producciones
      .filter((p) => p.estado === "EN_PROCESO" && p.id_empleado && p.id_orden_produccion !== produccion.id_orden_produccion)
      .map((p) => [p.id_empleado, p.id_orden_produccion])
  );
  const empleadosActivos = empleados.filter((emp) => emp.estado === "ACTIVO");

  const siguientes = estadosSiguientesProduccion(produccion.estado);
  const opciones = [produccion.estado, ...siguientes];
  const elegido = nuevoEstado || produccion.estado;
  const sinCambios = elegido === produccion.estado;
  const inicia = elegido === "EN_PROCESO";
  const finaliza = elegido === "FINALIZADA";
  // Órdenes que se iniciaron antes de existir el "empleado encargado": aquí todavía se puede indicar uno.
  const pideEmpleadoAlFinalizar = finaliza && !produccion.id_empleado;
  const eligeEmpleado = inicia || pideEmpleadoAlFinalizar;

  const guardar = async (e) => {
    e.preventDefault();
    if (sinCambios || enviando) return;
    if (inicia && !empleado) {
      setError("Elige el empleado encargado de la producción");
      return;
    }
    if (observaciones.length > MAX_OBSERVACIONES) {
      setError(`Las observaciones no pueden superar ${MAX_OBSERVACIONES} caracteres`);
      return;
    }
    setEnviando(true);
    setError("");
    // La cantidad producida no se manda: el sistema usa la del pedido.
    const extra = inicia
      ? { id_empleado: empleado }
      : finaliza
        ? { fecha_produccion: fecha || undefined, id_empleado: pideEmpleadoAlFinalizar ? empleado || undefined : undefined }
        : {};
    // Las observaciones quedan en el historial junto al cambio de estado.
    const r = await cambiarEstadoProduccion(produccion.id_orden_produccion, elegido, {
      ...extra,
      ...(observaciones.trim() ? { motivo: observaciones.trim() } : {}),
    });
    setEnviando(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    navigate("/produccion");
  };

  return (
    <div className="produccion-page">
      <div className="produccion-header">
        <div>
          <h1>Editar producción</h1>
        </div>

        <div className="produccion-header-acciones">
          <HistorialProduccion produccion={produccion} />

          <button type="button" className="btn-volver-produccion" onClick={() => navigate("/produccion")}>
            ← Volver
          </button>
        </div>
      </div>

      <form className="pedido-form" onSubmit={guardar}>
        <DatosProduccion produccion={produccion} />

        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>Estado de la producción #{codigoProduccion(produccion.id_orden_produccion)}</h2>
            <p>El estado solo puede avanzar. Al iniciar se elige el empleado encargado (una producción a la vez) y al finalizar lo producido entra al inventario.</p>
          </div>

          <div className="form-grid">
            <div className="form-campo">
              <label htmlFor="estado_produccion">Estado</label>
              <select
                id="estado_produccion"
                value={elegido}
                onChange={(e) => {
                  setNuevoEstado(e.target.value);
                  setEmpleado("");
                  setError("");
                }}
                disabled={siguientes.length === 0}
              >
                {opciones.map((estado) => (
                  <option key={estado} value={estado}>
                    {etiquetaEstadoProduccion(estado)}
                  </option>
                ))}
              </select>
              {siguientes.length === 0 && <small>Esta producción ya está en su último estado.</small>}
            </div>

            {/* El empleado va junto al estado: se elige al iniciar y se ve (solo lectura) al finalizar */}
            {eligeEmpleado && (
              <div className="form-campo">
                <label htmlFor="empleado_produccion">Empleado encargado</label>
                <SelectorBuscable
                  id="empleado_produccion"
                  name="empleado_produccion"
                  opciones={empleadosActivos.map((emp) => {
                    const enOtra = ocupados.get(emp.id_empleado);
                    return {
                      valor: emp.id_empleado,
                      titulo: enOtra ? `${emp.nombre_completo} (ocupado: producción #${codigoProduccion(enOtra)})` : emp.nombre_completo,
                      documento: emp.numero_documento,
                      tipoDocumento: emp.tipo_documento,
                      deshabilitada: Boolean(enOtra),
                    };
                  })}
                  value={String(empleado || "")}
                  onChange={(valor) => {
                    setEmpleado(valor);
                    setError("");
                  }}
                  placeholder="Escribe el documento o el nombre del empleado"
                  textoVacio="Ningún empleado coincide con lo escrito"
                  required={inicia}
                />
              </div>
            )}

            {finaliza && !pideEmpleadoAlFinalizar && (
              <div className="form-campo">
                <label htmlFor="empleado_produccion">Empleado encargado</label>
                <input id="empleado_produccion" type="text" value={produccion.empleado || "—"} readOnly />
              </div>
            )}

            {finaliza && (
              <>
                <div className="form-campo">
                  <label htmlFor="cantidad_producida">Cantidad producida ({produccion.unidad_medida})</label>
                  <input
                    id="cantidad_producida"
                    type="text"
                    value={Number(produccion.cantidad).toLocaleString("es-CO", { maximumFractionDigits: 6 })}
                    readOnly
                  />
                </div>

                <div className="form-campo">
                  <label htmlFor="fecha_produccion">Fecha de producción</label>
                  <input id="fecha_produccion" type="date" max={hoyISO()} value={fecha} onChange={(e) => setFecha(e.target.value)} />
                </div>
              </>
            )}

            <div className="form-campo campo-ancho">
              <label htmlFor="observaciones_produccion">Observaciones (opcional)</label>
              <textarea
                id="observaciones_produccion"
                name="observaciones"
                rows={3}
                maxLength={MAX_OBSERVACIONES}
                placeholder="Ej. Se terminó con retraso por falta de insumo"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                disabled={siguientes.length === 0}
              />
              <small>
                Quedan guardadas en el historial de la producción. {observaciones.length}/{MAX_OBSERVACIONES}
              </small>
            </div>
          </div>
        </section>

        {error && <span className="err">{error}</span>}

        <div className="form-acciones-pedido">
          <button type="button" className="btn-cancelar-pedido" onClick={() => navigate("/produccion")}>
            Cancelar
          </button>
          <button type="submit" className="btn-guardar-pedido" disabled={sinCambios || enviando}>
            Guardar estado
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditarProduccion;
