import { useState } from "react";
import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import BotonEliminar from "@/shared/components/BotonEliminar.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import Modal from "@/shared/components/Modal.jsx";
import Tabla, { BotonIcono, Doble, InterruptorEstado } from "@/shared/components/Tabla.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import MinaForm from "@/features/minas/components/MinaForm.jsx";
import AcopioForm from "@/features/minas/components/AcopioForm.jsx";
import {
  actualizarAcopio,
  actualizarMina,
  cambiarEstadoAcopio,
  cambiarEstadoMina,
  crearAcopio,
  crearMina,
  eliminarAcopio,
  eliminarMina,
} from "@/features/minas/services/minas.js";

// Columnas del Excel: lo mismo que se ve en pantalla.
const columnasExcelMinas = [
  { titulo: "Mina", valor: (m) => m.nombre },
  { titulo: "Departamento", valor: (m) => m.departamento },
  { titulo: "Municipio", valor: (m) => m.municipio },
  { titulo: "Acopios", valor: (m) => (m.acopios || []).map((a) => a.nombre).join(", ") },
  { titulo: "Estado", valor: (m) => m.estado },
];
const columnasExcelAcopios = [
  { titulo: "Acopio", valor: (a) => a.nombre },
  { titulo: "Mina", valor: (a) => a.mina },
  { titulo: "Dirección", valor: (a) => a.direccion },
  { titulo: "Estado", valor: (a) => a.estado },
];

const textoIncluye = (valor, texto) =>
  String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .includes(texto);
const normalizar = (t) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * Módulo único de Minas y acopios: aquí se registran, editan, activan/inactivan y eliminan las minas y los acopios.
 * Compras, Pedidos, Ventas e Insumos leen estas mismas minas y acopios (solo los activos).
 */
export default function Minas() {
  const { lista: minas, cargando: cargandoMinas, error: errorMinas, recargar: recargarMinas } = useListaApi("/minas");
  const { lista: acopios, cargando: cargandoAcopios, error: errorAcopios, recargar: recargarAcopios } = useListaApi("/minas/acopios");

  const [pestana, setPestana] = useState("minas"); // "minas" | "acopios"
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");
  const [filtroMina, setFiltroMina] = useState(""); // solo en la pestaña de acopios
  // Ventana abierta: { tipo: "mina" | "acopio", registro?: objeto, idMina?: string }
  const [ventana, setVentana] = useState(null);

  const recargarTodo = () => Promise.all([recargarMinas(), recargarAcopios()]);

  // La mina que se está editando se toma de la lista para que su ventana siempre muestre los datos al día.
  const minaEnEdicion = ventana?.tipo === "mina" && ventana.registro ? minas.find((m) => m.id_mina === ventana.registro.id_mina) || ventana.registro : null;

  // Acciones sobre los acopios de la mina que se está editando (actúan al instante y refrescan la lista).
  const accionAcopio = async (promesa) => {
    const r = await promesa;
    await recargarTodo();
    return r;
  };

  // Si algo sale mal se avisa con el mensaje del servidor (ej. no se puede eliminar una mina con acopios); luego se relee todo.
  const conAviso = async (promesa) => {
    const r = await promesa;
    if (!r.ok) alert(r.error);
    recargarTodo();
  };

  const guardar = (tipo) => async (datos) => {
    const editando = ventana?.registro;
    const r =
      tipo === "mina"
        ? editando
          ? await actualizarMina(editando.id_mina, datos)
          : await crearMina(datos)
        : editando
        ? await actualizarAcopio(editando.id_acopio, datos)
        : await crearAcopio(datos);
    if (r.ok) {
      await recargarTodo();
      setVentana(null);
    }
    return r;
  };

  const texto = normalizar(busqueda);
  const minasFiltradas = masRecientesPrimero(minas, "id_mina").filter(
    (m) =>
      (estado === "TODOS" || m.estado === estado) &&
      (!texto ||
        textoIncluye(m.nombre, texto) ||
        textoIncluye(m.departamento, texto) ||
        textoIncluye(m.municipio, texto) ||
        (m.acopios || []).some((a) => textoIncluye(a.nombre, texto)))
  );
  const acopiosFiltrados = masRecientesPrimero(acopios, "id_acopio").filter(
    (a) =>
      (estado === "TODOS" || a.estado === estado) &&
      (!filtroMina || String(a.id_mina) === filtroMina) &&
      (!texto || textoIncluye(a.nombre, texto) || textoIncluye(a.mina, texto) || textoIncluye(a.direccion, texto))
  );

  const pagMinas = usePaginacion(minasFiltradas);
  const pagAcopios = usePaginacion(acopiosFiltrados);
  const pag = pestana === "minas" ? pagMinas : pagAcopios;

  const verAcopiosDe = (idMina) => {
    setPestana("acopios");
    setFiltroMina(String(idMina));
    setBusqueda("");
    setEstado("TODOS");
  };

  const cambiarPestana = (nueva) => {
    setPestana(nueva);
    setBusqueda("");
    setEstado("TODOS");
    if (nueva === "minas") setFiltroMina("");
  };

  const cantidades = {
    minas: { total: minas.length, activas: minas.filter((m) => m.estado === "ACTIVO").length },
    acopios: { total: acopios.length, activas: acopios.filter((a) => a.estado === "ACTIVO").length },
  };

  return (
    <div className="clientes-page minas-page">
      <div className="clientes-header">
        <div>
          <h1>Minas y acopios</h1>
        </div>

        <Permiso accion="crear">
          <button
            type="button"
            className="btn-registrar-cliente"
            onClick={() =>
              setVentana(
                pestana === "minas" ? { tipo: "mina" } : { tipo: "acopio", idMina: filtroMina }
              )
            }
          >
            {pestana === "minas" ? "+ Registrar mina" : "+ Registrar acopio"}
          </button>
        </Permiso>
      </div>

      <div className="insumos-tabs">
        <button type="button" className={`insumo-tab ${pestana === "minas" ? "active" : ""}`} onClick={() => cambiarPestana("minas")}>
          Minas ({cantidades.minas.total})
        </button>
        <button type="button" className={`insumo-tab ${pestana === "acopios" ? "active" : ""}`} onClick={() => cambiarPestana("acopios")}>
          Acopios ({cantidades.acopios.total})
        </button>
      </div>

      <div className="clientes-filtros">
        <div className="campo-busqueda-cliente">
          <input
            type="text"
            placeholder={pestana === "minas" ? "Mina, departamento, municipio o acopio" : "Acopio, mina o dirección"}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        {pestana === "acopios" && (
          <div className="campo-filtro-cliente">
            <select value={filtroMina} onChange={(e) => setFiltroMina(e.target.value)}>
              <option value="">Todas las minas</option>
              {minas.map((m) => (
                <option key={m.id_mina} value={m.id_mina}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="campo-filtro-cliente">
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="TODOS">Todos</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </div>
      </div>

      <Permiso dato="estadisticas">
        <div className="clientes-resumen">
          <div className="resumen-cliente-item">
            <span>{pestana === "minas" ? "Total minas" : "Total acopios"}</span>
            <strong>{cantidades[pestana].total}</strong>
          </div>
          <div className="resumen-cliente-item">
            <span>Activos</span>
            <strong>{cantidades[pestana].activas}</strong>
          </div>
          <div className="resumen-cliente-item">
            <span>Inactivos</span>
            <strong>{cantidades[pestana].total - cantidades[pestana].activas}</strong>
          </div>
        </div>
      </Permiso>

      <div className="clientes-lista">
        <BarraListado
          pag={pag}
          archivo={pestana === "minas" ? "minas" : "acopios"}
          excel
          columnas={pestana === "minas" ? columnasExcelMinas : columnasExcelAcopios}
        />

        {pestana === "minas" ? (
          <Tabla
            filas={pagMinas.items}
            clave={(m) => m.id_mina}
            vacio={
              <div className="sin-clientes">
                <h3>{cargandoMinas ? "Cargando minas..." : "No se encontraron minas"}</h3>
                <p>{errorMinas || (cargandoMinas ? "" : "Intenta cambiar los filtros de búsqueda.")}</p>
              </div>
            }
            columnas={[
              {
                titulo: "Mina",
                render: (m) => <Doble principal={m.nombre} secundario={[m.municipio, m.departamento].filter(Boolean).join(", ") || "Sin ubicación"} />,
              },
              {
                titulo: "Acopios",
                render: (m) => (
                  <button type="button" className="btn-ver-acopios" onClick={() => verAcopiosDe(m.id_mina)} title="Ver los acopios de esta mina">
                    {m.cantidad_acopios === 0
                      ? "Sin acopios"
                      : `${m.cantidad_acopios} ${m.cantidad_acopios === 1 ? "acopio" : "acopios"}`}
                    {m.cantidad_acopios > 0 && (
                      <span className="minas-acopios-nombres">{(m.acopios || []).map((a) => a.nombre).join(", ")}</span>
                    )}
                  </button>
                ),
              },
            ]}
            interruptor={{
              render: (m) => (
                <InterruptorEstado
                  activo={m.estado === "ACTIVO"}
                  nombre={m.nombre}
                  onCambiar={() => conAviso(cambiarEstadoMina(m.id_mina))}
                />
              ),
            }}
            acciones={(m) => (
              <>
                <Permiso accion="crear">
                  <BotonIcono
                    icono="mas"
                    titulo="Agregar acopio a esta mina"
                    onClick={() => setVentana({ tipo: "acopio", idMina: String(m.id_mina) })}
                  />
                </Permiso>
                <Permiso accion="editar">
                  <BotonIcono icono="editar" titulo="Editar" tono="dorado" onClick={() => setVentana({ tipo: "mina", registro: m })} />
                </Permiso>
                <BotonEliminar
                  icono
                  entidad={m.cantidad_acopios > 0 ? "mina y sus acopios" : "mina"}
                  nombre={m.nombre}
                  onConfirmar={() => conAviso(eliminarMina(m.id_mina))}
                />
              </>
            )}
          />
        ) : (
          <Tabla
            filas={pagAcopios.items}
            clave={(a) => a.id_acopio}
            vacio={
              <div className="sin-clientes">
                <h3>{cargandoAcopios ? "Cargando acopios..." : "No se encontraron acopios"}</h3>
                <p>{errorAcopios || (cargandoAcopios ? "" : "Intenta cambiar los filtros de búsqueda.")}</p>
              </div>
            }
            columnas={[
              {
                titulo: "Acopio",
                render: (a) => <Doble principal={a.nombre} secundario={a.direccion || "Sin dirección"} />,
              },
              {
                titulo: "Mina",
                render: (a) => <Doble principal={a.mina || "—"} secundario={a.estado_mina === "INACTIVO" ? "Mina inactiva" : ""} />,
              },
            ]}
            interruptor={{
              render: (a) => (
                <InterruptorEstado
                  activo={a.estado === "ACTIVO"}
                  nombre={a.nombre}
                  onCambiar={() => conAviso(cambiarEstadoAcopio(a.id_acopio))}
                />
              ),
            }}
            acciones={(a) => (
              <>
                <Permiso accion="editar">
                  <BotonIcono icono="editar" titulo="Editar" tono="dorado" onClick={() => setVentana({ tipo: "acopio", registro: a })} />
                </Permiso>
                <BotonEliminar icono entidad="acopio" nombre={a.nombre} onConfirmar={() => conAviso(eliminarAcopio(a.id_acopio))} />
              </>
            )}
          />
        )}
      </div>

      <Paginador pag={pag} />

      {ventana?.tipo === "mina" && (
        <Modal
          titulo={minaEnEdicion ? "Editar mina" : "Registrar mina"}
          subtitulo={minaEnEdicion ? minaEnEdicion.nombre : "Se podrá elegir en compras, pedidos, ventas e insumos"}
          ancho={680}
          onCerrar={() => setVentana(null)}
        >
          <MinaForm
            mina={minaEnEdicion}
            minas={minas}
            acopios={acopios}
            onGuardar={guardar("mina")}
            onCancelar={() => setVentana(null)}
            onCrearAcopio={(nombre) => accionAcopio(crearAcopio({ id_mina: minaEnEdicion.id_mina, nombre }))}
            onCambiarEstadoAcopio={(id) => accionAcopio(cambiarEstadoAcopio(id))}
            onEliminarAcopio={(id) => accionAcopio(eliminarAcopio(id))}
          />
        </Modal>
      )}

      {ventana?.tipo === "acopio" && (
        <Modal
          titulo={ventana.registro ? "Editar acopio" : "Registrar acopio"}
          subtitulo={ventana.registro ? ventana.registro.nombre : "Cada acopio pertenece a una mina"}
          ancho={620}
          onCerrar={() => setVentana(null)}
        >
          <AcopioForm
            acopio={ventana.registro || null}
            minas={minas}
            acopios={acopios}
            idMinaInicial={ventana.idMina || ""}
            onGuardar={guardar("acopio")}
            onCancelar={() => setVentana(null)}
          />
        </Modal>
      )}
    </div>
  );
}
