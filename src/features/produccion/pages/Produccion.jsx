import BotonAnular from "@/shared/components/BotonAnular.jsx";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import ProduccionFiltros from "@/features/produccion/components/ProduccionFiltros.jsx";
import {
  cambiarEstadoProduccion,
  cantidadTexto,
  codigoProduccion,
  esOro,
  etiquetaEstadoProduccion,
  formatoMonto,
} from "@/features/produccion/services/produccion.js";
import { codigoPedido } from "@/features/pedidos/services/pedidos.js";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { puedeVerDato } from "@/shared/services/permisos.js";
import Permiso from "@/shared/components/Permiso.jsx";
import Tabla, { BotonIcono, Doble } from "@/shared/components/Tabla.jsx";
import HistorialProduccion from "@/features/produccion/components/HistorialProduccion.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";

// Columnas del Excel: lo mismo que se ve en pantalla.
const columnasExcel = [
  { titulo: "Producción", valor: (p) => codigoProduccion(p.id_orden_produccion) },
  { titulo: "Insumo", valor: (p) => p.insumo },
  { titulo: "Cantidad", valor: (p) => cantidadTexto(p) },
  { titulo: "Fecha de inicio", valor: (p) => formatearFecha(p.fecha_inicio) },
  { titulo: "Cliente", valor: (p) => p.cliente },
  { titulo: "Pedido", valor: (p) => codigoPedido(p.id_pedido) },
  { titulo: "Mina", valor: (p) => p.mina },
  { titulo: "Monto (COP)", valor: (p) => Number(p.monto) },
  { titulo: "Estado", valor: (p) => etiquetaEstadoProduccion(p.estado) },
];

const filtrarColumnasExcel = () =>
  columnasExcel.filter(
    (c) =>
      (c.titulo !== "Monto (COP)" || puedeVerDato("precios")) &&
      (c.titulo !== "Cantidad" || puedeVerDato("cantidades"))
  );

const Produccion = () => {
  const navigate = useNavigate();

  const [busqueda, setBusqueda] = useState("");
  const [material, setMaterial] = useState("TODOS");
  const [estado, setEstado] = useState("TODOS");

  const { lista: producciones, cargando, error: errorCarga, recargar } = useListaApi("/produccion");

  // Anular guarda en la base de datos (solo se puede mientras la producción no esté finalizada).
  const anularProduccion = async (produccion, motivo) => {
    const r = await cambiarEstadoProduccion(produccion.id_orden_produccion, "ANULADA", { motivo });
    if (!r.ok) alert(r.error);
    recargar();
  };

  const produccionesFiltradas = masRecientesPrimero(producciones, "id_orden_produccion").filter((produccion) => {
    const texto = busqueda.toLowerCase();

    const coincideMaterial =
      material === "TODOS" || (material === "ORO" ? esOro(produccion) : !esOro(produccion));
    const coincideEstado = estado === "TODOS" || produccion.estado === estado;

    return (
      coincideMaterial &&
      coincideEstado &&
      (
        produccion.insumo.toLowerCase().includes(texto) ||
        produccion.cliente.toLowerCase().includes(texto) ||
        codigoPedido(produccion.id_pedido).toLowerCase().includes(texto) ||
        (produccion.mina || "").toLowerCase().includes(texto) ||
        formatearFecha(produccion.fecha_inicio).includes(texto)
      )
    );
  });

  const sumar = (lista) => lista.reduce((acc, p) => acc + (Number(p.cantidad) || 0), 0);
  const vigentes = produccionesFiltradas.filter((p) => p.estado !== "ANULADA");
  // Resumen general (no depende de los filtros): solo producciones vigentes.
  const vigentesTotales = producciones.filter((p) => p.estado !== "ANULADA");
  const cantidadOro = vigentesTotales.filter(esOro).length;
  const cantidadArenas = vigentesTotales.filter((p) => !esOro(p)).length;
  const montoTotal = vigentesTotales.reduce((acc, p) => acc + (Number(p.monto) || 0), 0);
  const totalOro = sumar(vigentes.filter(esOro));
  const totalPoli = sumar(vigentes.filter((p) => !esOro(p)));
  const fmt = (n) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 });

  const pag = usePaginacion(produccionesFiltradas);

  return (
    <div className="produccion-page">
      <div className="produccion-header">
        <div>
          <h1>Producción</h1>
        </div>
      </div>

      <ProduccionFiltros
        busqueda={busqueda}
        setBusqueda={setBusqueda}
        material={material}
        setMaterial={setMaterial}
        estado={estado}
        setEstado={setEstado}
      />

      <Permiso dato="estadisticas"><div className="produccion-resumen">
        <div className="resumen-produccion-item">
          <span>Total de producciones</span>
          <strong>{producciones.length}</strong>
        </div>
        <div className="resumen-produccion-item">
          <span>Producciones de oro</span>
          <strong>{cantidadOro}</strong>
        </div>
        <div className="resumen-produccion-item">
          <span>Producciones de arenas</span>
          <strong>{cantidadArenas}</strong>
        </div>
        <div className="resumen-produccion-item">
          <span>Monto total de producciones</span>
          <strong>{formatoMonto(montoTotal)}</strong>
        </div>
        <div className="resumen-produccion-item">
          <span>Total oro en producción</span>
          <strong>{fmt(totalOro)} g</strong>
        </div>
        <div className="resumen-produccion-item">
          <span>Total polimetálico en producción</span>
          <strong>{fmt(totalPoli)} g/t</strong>
        </div>
      </div></Permiso>

      <div className="producciones-lista">

        <BarraListado pag={pag} archivo="produccion" excel columnas={filtrarColumnasExcel()} />

        <Tabla
          filas={pag.items}
          clave={(p) => p.id_orden_produccion}
          claseFila={(p) => (p.estado === "ANULADA" ? "fila-anulada" : "")}
          vacio={
            <div className="sin-producciones">
              <h3>No se encontraron producciones</h3>
              <p>{errorCarga || (cargando ? "" : "Las órdenes de producción se crean solas al registrar un pedido.")}</p>
            </div>
          }
          columnas={[
            { titulo: "Fecha de inicio", sinSalto: true, render: (p) => formatearFecha(p.fecha_inicio) },
            { titulo: "Insumo / material", fuerte: true, render: (p) => p.insumo },
            { titulo: "Cantidad", dato: "cantidades", sinSalto: true, render: (p) => cantidadTexto(p) },
            { titulo: "Cliente", render: (p) => <Doble principal={p.cliente} secundario={codigoPedido(p.id_pedido)} /> },
            { titulo: "Mina", render: (p) => p.mina },
            {
              titulo: "Monto",
              dato: "precios",
              alinear: "der",
              sinSalto: true,
              render: (p) => formatoMonto(p.monto),
            },
            {
              titulo: "Estado",
              render: (p) =>
                p.estado ? (
                  <span className={`estado-produccion estado-produccion-${p.estado.toLowerCase()}`}>
                    {etiquetaEstadoProduccion(p.estado)}
                  </span>
                ) : (
                  "—"
                ),
            },
          ]}
          acciones={(p) => (
            <>
              <BotonIcono icono="ver" titulo="Consultar" onClick={() => navigate(`/produccion/consultar/${p.id_orden_produccion}`)} />
              <Permiso accion="editar">
                <BotonIcono
                  icono="editar"
                  titulo="Cambiar estado"
                  tono="dorado"
                  deshabilitado={p.estado === "ANULADA" || p.estado === "FINALIZADA"}
                  onClick={() => navigate(`/produccion/editar/${p.id_orden_produccion}`)}
                />
              </Permiso>
              <HistorialProduccion icono produccion={p} />
              <BotonAnular
                icono
                entidad="registro de producción"
                nombre={`${p.insumo} (${formatearFecha(p.fecha_inicio)})`}
                deshabilitado={p.estado === "ANULADA" || p.estado === "FINALIZADA"}
                onConfirmar={(m) => anularProduccion(p, m)}
              />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
};

export default Produccion;
