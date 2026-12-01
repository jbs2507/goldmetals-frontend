import { useEffect, useState } from "react";
import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import BotonEliminar from "@/shared/components/BotonEliminar.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import Modal from "@/shared/components/Modal.jsx";
import Tabla, { BotonIcono, Doble, InterruptorEstado } from "@/shared/components/Tabla.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import LeyForm from "@/features/leyes/components/LeyForm.jsx";
import { formatoValorCompra } from "@/features/compras/services/compras.js";
import {
  actualizarLey,
  actualizarPreciosConMercado,
  cambiarEstadoLey,
  consultarMercadoLeyes,
  crearLey,
  eliminarLey,
} from "@/features/leyes/services/leyes.js";

// Columnas del Excel: lo mismo que se ve en pantalla.
const columnasExcel = [
  { titulo: "Ley", valor: (l) => l.nombre },
  { titulo: "Precio unitario (COP)", valor: (l) => l.precio_unitario ?? "" },
  { titulo: "Estado", valor: (l) => l.estado },
];

const normalizar = (t) =>
  String(t || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * Módulo Leyes: aquí se registran, editan, activan/inactivan y eliminan las leyes del oro (24k, 22k, 18k...) con su precio unitario.
 * El detalle de la compra lee estas mismas leyes (solo las activas): al elegir una, el precio unitario sale solo.
 */
export default function Leyes() {
  const { lista: leyes, cargando, error, recargar } = useListaApi("/leyes");

  // Precio del oro en vivo (API de oro × TRM). Si la fuente no responde, el módulo sigue funcionando con los precios escritos.
  const [mercado, setMercado] = useState(null);
  const [errorMercado, setErrorMercado] = useState("");
  const [actualizando, setActualizando] = useState(false);
  const [aviso, setAviso] = useState("");

  const cargarMercado = async () => {
    const r = await consultarMercadoLeyes();
    if (r.ok) {
      setMercado(r.datos);
      setErrorMercado("");
    } else {
      setErrorMercado(r.error);
    }
  };
  useEffect(() => {
    cargarMercado();
  }, []);

  // Pone en todas las leyes con quilates el precio del mercado de hoy.
  const actualizarConMercado = async () => {
    setActualizando(true);
    setAviso("");
    const r = await actualizarPreciosConMercado();
    setActualizando(false);
    if (!r.ok) {
      setErrorMercado(r.error);
      return;
    }
    setErrorMercado("");
    await Promise.all([recargar(), cargarMercado()]);
    const n = r.datos.actualizadas.length;
    const omitidas = r.datos.omitidas.length ? ` (sin quilates en el nombre, no se tocaron: ${r.datos.omitidas.join(", ")})` : "";
    setAviso(`Se actualizaron ${n} ${n === 1 ? "ley" : "leyes"} con el precio del mercado de hoy${omitidas}.`);
  };

  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");
  // Ventana abierta: { registro?: objeto } (sin registro = registrar una nueva)
  const [ventana, setVentana] = useState(null);

  // Si algo sale mal se avisa con el mensaje del servidor (ej. no se puede eliminar una ley ya usada); luego se relee todo.
  const conAviso = async (promesa) => {
    const r = await promesa;
    if (!r.ok) alert(r.error);
    recargar();
  };

  const guardar = async (datos) => {
    const editando = ventana?.registro;
    const r = editando ? await actualizarLey(editando.id_ley, datos) : await crearLey(datos);
    if (r.ok) {
      await recargar();
      setVentana(null);
    }
    return r;
  };

  const texto = normalizar(busqueda);
  const filtradas = masRecientesPrimero(leyes, "id_ley").filter(
    (l) => (estado === "TODOS" || l.estado === estado) && (!texto || normalizar(l.nombre).includes(texto))
  );
  const pag = usePaginacion(filtradas);

  const total = leyes.length;
  const activas = leyes.filter((l) => l.estado === "ACTIVO").length;

  return (
    <div className="clientes-page minas-page">
      <div className="clientes-header">
        <div>
          <h1>Leyes</h1>
        </div>

        <Permiso accion="crear">
          <button type="button" className="btn-registrar-cliente" onClick={() => setVentana({})}>
            + Registrar ley
          </button>
        </Permiso>
      </div>

      <Permiso dato="precios">
        <section className="leyes-mercado" aria-label="Precio del oro en el mercado">
          <div className="leyes-mercado-precio">
            <span className="leyes-mercado-titulo">Oro 24k hoy (mercado)</span>
            <strong>{mercado ? `${formatoValorCompra(mercado.precio_24k_gramo, "COP")} / g` : errorMercado ? "No disponible" : "Consultando..."}</strong>
          </div>

          {mercado && (
            <ul className="leyes-mercado-datos">
              <li>
                <span>Onza troy</span>
                <b>{formatoValorCompra(mercado.oro_usd_onza, "USD")} USD</b>
              </li>
              <li>
                <span>TRM</span>
                <b>{formatoValorCompra(mercado.trm, "COP")}</b>
              </li>
            </ul>
          )}

          <Permiso accion="editar">
            <button type="button" className="btn-actualizar-mercado" onClick={actualizarConMercado} disabled={actualizando || !mercado}>
              {actualizando ? "Actualizando..." : "Actualizar precios"}
            </button>
          </Permiso>
        </section>
        {errorMercado && <div className="mensaje-error-usuario">{errorMercado}</div>}
        {aviso && <p className="nota-insumo-automatico">{aviso}</p>}
      </Permiso>

      <div className="clientes-filtros">
        <div className="campo-busqueda-cliente">
          <input type="text" placeholder="Buscar ley (ej. 24k)" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>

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
            <span>Total leyes</span>
            <strong>{total}</strong>
          </div>
          <div className="resumen-cliente-item">
            <span>Activas</span>
            <strong>{activas}</strong>
          </div>
          <div className="resumen-cliente-item">
            <span>Inactivas</span>
            <strong>{total - activas}</strong>
          </div>
        </div>
      </Permiso>

      <div className="clientes-lista">
        <BarraListado pag={pag} archivo="leyes" excel columnas={columnasExcel} />

        <Tabla
          filas={pag.items}
          clave={(l) => l.id_ley}
          vacio={
            <div className="sin-clientes">
              <h3>{cargando ? "Cargando leyes..." : "No se encontraron leyes"}</h3>
              <p>{error || (cargando ? "" : "Intenta cambiar los filtros de búsqueda.")}</p>
            </div>
          }
          columnas={[
            {
              titulo: "Ley",
              render: (l) => <Doble principal={l.nombre} secundario={l.precio_unitario === null ? "Sin precio: asígnalo para usarla" : ""} />,
            },
            {
              titulo: "Precio unitario",
              render: (l) => (
                <Permiso dato="precios">
                  {l.precio_unitario === null ? "—" : `${formatoValorCompra(l.precio_unitario, "COP")} / g`}
                </Permiso>
              ),
            },
          ]}
          interruptor={{
            render: (l) => (
              <InterruptorEstado activo={l.estado === "ACTIVO"} nombre={l.nombre} onCambiar={() => conAviso(cambiarEstadoLey(l.id_ley))} />
            ),
          }}
          acciones={(l) => (
            <>
              <Permiso accion="editar">
                <BotonIcono icono="editar" titulo="Editar" tono="dorado" onClick={() => setVentana({ registro: l })} />
              </Permiso>
              <BotonEliminar icono entidad="ley" nombre={l.nombre} onConfirmar={() => conAviso(eliminarLey(l.id_ley))} />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />

      {ventana && (
        <Modal
          titulo={ventana.registro ? "Editar ley" : "Registrar ley"}
          subtitulo={ventana.registro ? ventana.registro.nombre : "Se podrá elegir en el detalle de las compras"}
          ancho={620}
          onCerrar={() => setVentana(null)}
        >
          <LeyForm ley={ventana.registro || null} leyes={leyes} mercado={mercado} onGuardar={guardar} onCancelar={() => setVentana(null)} />
        </Modal>
      )}
    </div>
  );
}
