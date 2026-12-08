import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import BotonAnular from "@/shared/components/BotonAnular.jsx";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { codigoInsumo, codigoOrigen, disponibleMostrado, textoPedido, lineasVentas } from "@/features/insumos/services/insumosVinculos.js";
import Permiso from "@/shared/components/Permiso.jsx";
import Tabla, { BotonIcono, Doble } from "@/shared/components/Tabla.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { anularIngreso } from "@/shared/services/inventario.js";

const formatearUnidad = (unidad) => ({
  g: "Gramos (g)",
  "g/t": "Gramos por tonelada (g/t)",
}[unidad] || unidad);

export default function Insumos() {
  const navigate = useNavigate();
  // La pestaña vive en la dirección (?tipo=polimetalico) para que no se pierda al abrir el registro o al volver.
  const [params, setParams] = useSearchParams();
  const tipo = params.get("tipo") === "polimetalico" ? "POLIMETALICO" : "ORO";
  const [busqueda, setBusqueda] = useState("");

  // Todo sale del inventario real de la base de datos (si ya se había cargado, se muestra al instante).
  //  - ORO entra con las compras aprobadas y sale con las ventas.
  //  - MATERIALES POLIMETÁLICOS entran a mano (se registran aquí) y salen con las ventas.
  const { lista: movimientos, cargando: cargandoInventario, error: errorInventario, recargar } = useListaApi("/inventario");

  const entradasOro = useMemo(
    () =>
      movimientos
        .filter((m) => m.tipo_insumo === "ORO" && m.sentido === "ENTRADA")
        .map((m) => ({ ...m, id_insumo: m.id_movimiento, compra_asociada: m.id_compra, venta_asociada: m.id_venta })),
    [movimientos]
  );
  // Existencias: lo que ha entrado menos lo que ha salido, sin contar movimientos anulados.
  const existenciasOro = movimientos
    .filter((m) => m.tipo_insumo === "ORO" && m.estado === "VIGENTE")
    .reduce((suma, m) => suma + (m.sentido === "ENTRADA" ? m.cantidad : -m.cantidad), 0);

  const entradasPoli = useMemo(
    () =>
      movimientos
        .filter((m) => m.tipo_insumo === "POLIMETALICO" && m.sentido === "ENTRADA")
        .map((m) => ({ ...m, id_insumo: m.id_movimiento, compra_asociada: m.id_compra, venta_asociada: m.id_venta })),
    [movimientos]
  );

  const listaActual = tipo === "ORO" ? entradasOro : entradasPoli;

  // Solo se anulan los ingresos manuales (materiales); un ingreso de oro se anula anulando su compra.
  // Si el servidor lo rechaza se avisa con su mensaje; luego se relee la lista.
  const anularInsumo = async (id, motivo) => {
    const r = await anularIngreso(id, motivo);
    if (!r.ok) alert(r.error);
    recargar();
  };

  const insumosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return masRecientesPrimero(listaActual, "id_insumo").filter((insumo) => {
      const coincideBusqueda = tipo === "ORO"
        ? codigoInsumo(insumo, tipo).toLowerCase().includes(texto)
        : insumo.nombre.toLowerCase().includes(texto) ||
          codigoInsumo(insumo, tipo).toLowerCase().includes(texto) ||
          insumo.mina.toLowerCase().includes(texto) ||
          insumo.acopio.toLowerCase().includes(texto);

      return coincideBusqueda;
    });
  }, [tipo, busqueda, listaActual]);

  const totalInsumos = listaActual.length;

  const cambiarTipo = (nuevoTipo) => {
    setParams(nuevoTipo === "POLIMETALICO" ? { tipo: "polimetalico" } : {}, { replace: true });
    setBusqueda("");
  };

  const pag = usePaginacion(insumosFiltrados);

  return (
    <div className="insumos-page">
      <div className="insumos-header">
        <div>
          <h1>Insumos</h1>
        </div>

        {tipo === "POLIMETALICO" && (
          <Permiso accion="crear"><button
            className="btn-registrar-insumo"
            onClick={() => navigate("/insumos/registrar?tipo=polimetalico")}
          >
            + Registrar insumo polimetálico
          </button></Permiso>
        )}
      </div>

      <div className="insumos-filtros">
        <div className="campo-busqueda-insumo">
          <span>⌕</span>
          <input
            type="text"
            placeholder={tipo === "ORO" ? "Buscar por código" : "Buscar por código, mina o acopio"}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

      </div>

      {tipo === "ORO" && (
        <p className="nota-insumo-automatico">
          El inventario de oro aumenta con las compras y disminuye con las ventas, por eso no se registra manualmente.
        </p>
      )}

      <div className="insumos-tabs" role="tablist" aria-label="Tipo de insumo">
        <button
          type="button"
          className={`insumo-tab ${tipo === "ORO" ? "active" : ""}`}
          onClick={() => cambiarTipo("ORO")}
          role="tab"
          aria-selected={tipo === "ORO"}
        >
          Insumos de oro
        </button>
        <button
          type="button"
          className={`insumo-tab ${tipo === "POLIMETALICO" ? "active" : ""}`}
          onClick={() => cambiarTipo("POLIMETALICO")}
          role="tab"
          aria-selected={tipo === "POLIMETALICO"}
        >
          Insumos polimetálicos
        </button>
      </div>

      <Permiso dato="estadisticas"><div className="insumos-resumen">
        <div className="resumen-insumo-item">
          <span>Total insumos</span>
          <strong>{totalInsumos}</strong>
        </div>
        {tipo === "ORO" && (
          <Permiso dato="cantidades">
            <div className="resumen-insumo-item">
              <span>Existencias de oro</span>
              <strong>{`${existenciasOro.toLocaleString("es-CO", { maximumFractionDigits: 6 })} g`}</strong>
            </div>
          </Permiso>
        )}
      </div></Permiso>

      <div className="insumos-lista">

        <BarraListado pag={pag} archivo="insumos" />

        <Tabla
          filas={pag.items}
          clave={(i) => i.id_insumo}
          claseFila={(i) => (i.estado === "ANULADO" ? "fila-anulada" : "")}
          vacio={
            <div className="sin-insumos">
              <h3>{cargandoInventario ? "Cargando insumos..." : "No se encontraron insumos"}</h3>
              <p>
                {errorInventario
                  ? errorInventario
                  : !cargandoInventario && listaActual.length === 0
                  ? tipo === "ORO"
                    ? "El oro entra al inventario cuando se aprueba una compra."
                    : "Registra el primer ingreso de material polimetálico."
                  : "Intenta cambiar los filtros de búsqueda."}
              </p>
            </div>
          }
          columnas={[
            // No se muestra el nombre (el oro y las arenas polimetálicas no cambian): cada ingreso se identifica por código.
            { titulo: "Código", sinSalto: true, render: (i) => codigoInsumo(i, tipo) },
            {
              titulo: "Cantidad",
              dato: "cantidades",
              sinSalto: true,
              render: (i) => (
                <Doble
                  principal={`${i.cantidad} ${tipo === "POLIMETALICO" ? i.unidad_medida : formatearUnidad(i.unidad_medida)}`}
                  secundario={i.estado === "ANULADO" || i.disponible === null ? "" : `Disponible: ${disponibleMostrado(i)}`}
                />
              ),
            },
            ...(tipo === "POLIMETALICO"
              ? [{ titulo: "Mina de origen", render: (i) => <Doble principal={i.mina} secundario={i.acopio} /> }]
              : []),
            { titulo: "Fecha de ingreso", sinSalto: true, render: (i) => formatearFecha(i.fecha_ingreso) },
            // En polimetálicos no se muestra el origen; el oro sí (siempre viene de una compra).
            ...(tipo === "ORO" ? [{ titulo: "Origen", sinSalto: true, render: (i) => codigoOrigen(i) }] : []),
            { titulo: "Pedido asociado", sinSalto: true, render: (i) => textoPedido(i.id_pedido) },
            {
              titulo: "Venta asociada",
              render: (i) => {
                const lineas = lineasVentas(i);
                return lineas.length ? lineas.map((l) => <div key={l}>{l}</div>) : "Aún no ha salido";
              },
            },
            {
              titulo: "Estado",
              render: (i) =>
                i.estado === "ANULADO" ? <span className="estado-insumo-unificado inactivo">ANULADO</span> : "Vigente",
            },
          ]}
          acciones={(i) => (
            <>
              <BotonIcono
                icono="ver"
                titulo="Consultar"
                onClick={() =>
                  navigate(
                    tipo === "ORO"
                      ? `/insumos-oro/consultar/${i.id_insumo}`
                      : `/insumos-polimetalicos/consultar/${i.id_insumo}`
                  )
                }
              />
              {tipo === "POLIMETALICO" && (
                <Permiso accion="editar">
                  <BotonIcono
                    icono="editar"
                    titulo="Editar"
                    deshabilitado={i.estado === "ANULADO" || !i.manual}
                    onClick={() => navigate(`/insumos-polimetalicos/editar/${i.id_movimiento}`)}
                  />
                </Permiso>
              )}
              <BotonAnular
                icono
                entidad="insumo"
                nombre={i.nombre}
                deshabilitado={i.estado === "ANULADO" || !i.manual}
                onConfirmar={(m) => anularInsumo(i.id_insumo, m)}
              />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
}
