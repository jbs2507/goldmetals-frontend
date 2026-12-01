import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import BotonAnular from "@/shared/components/BotonAnular.jsx";
import HistorialEstados from "@/shared/components/HistorialEstados.jsx";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import {
  cambiarEstadoPedido,
  codigoPedido,
  etiquetaEstadoPedido,
  pagoCompletoPedido,
} from "@/features/pedidos/services/pedidos.js";
import Permiso from "@/shared/components/Permiso.jsx";
import { puedeVerDato } from "@/shared/services/permisos.js";
import Tabla, { BotonIcono, Doble } from "@/shared/components/Tabla.jsx";

// Columnas del Excel: lo mismo que se ve en pantalla, con fechas y valores legibles.
const columnasExcel = [
  { titulo: "Pedido", valor: (p) => codigoPedido(p.id_pedido) },
  { titulo: "Cliente", valor: (p) => p.cliente },
  { titulo: "Mina", valor: (p) => p.mina || "" },
  { titulo: "Acopio", valor: (p) => p.acopio },
  { titulo: "Fecha del pedido", valor: (p) => formatearFecha(p.fecha_pedido) },
  { titulo: "Estado", valor: (p) => etiquetaEstadoPedido(p.estado) },
  { titulo: "Fecha del estado", valor: (p) => formatearFecha(p.fecha_estado || p.fecha_pedido) },
  { titulo: "Moneda", valor: (p) => p.moneda },
  { titulo: "Tasa de cambio", valor: (p) => p.tasa_cambio || "No aplica" },
  { titulo: "Valor total", valor: (p) => Number(p.valor_total) },
  { titulo: "Valor abonado", valor: (p) => Number(p.valor_pagado) },
  { titulo: "Saldo pendiente", valor: (p) => Math.round((Number(p.valor_total) - Number(p.valor_pagado)) * 100) / 100 },
  { titulo: "Pago completo", valor: (p) => (pagoCompletoPedido(p) ? "Sí" : "No") },
];

const COLUMNAS_PRECIO = ["Tasa de cambio", "Valor total", "Valor abonado", "Saldo pendiente", "Pago completo"];

const formatearValor = (valor, moneda) => {
  if (moneda === "USD") {
    return `$ ${Number(valor).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return `$ ${Number(valor).toLocaleString("es-CO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
};

// Por qué Editar está (o no) disponible: con varios productos, Producción debe finalizar TODOS antes de que el pedido quede Listo.
const tituloEditar = (p) => {
  if (p.estado === "LISTO") return "Editar: marcar como entregado";
  if (p.estado === "ENTREGADO") return "El pedido ya fue entregado";
  if (p.estado === "ANULADO") return "El pedido está anulado";
  const vigentes = (p.detalles || []).filter((d) => d.estado_produccion !== "ANULADA");
  const listos = vigentes.filter((d) => d.estado_produccion === "FINALIZADA").length;
  return `Disponible cuando Producción finalice todos los productos (${listos} de ${vigentes.length} listos)`;
};

const formatearEstado = (estado) => {
  if (estado === "EN_PRODUCCION") {
    return "EN PRODUCCIÓN";
  }

  return estado.replaceAll("_", " ");
};

export default function Pedidos() {
  const navigate = useNavigate();

  const { lista: pedidos, cargando, error: errorCarga, recargar } = useListaApi("/pedidos");
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");

  // Anular guarda en la base de datos y anula también las órdenes de producción que aún no terminaron.
  const anularPedido = async (id, motivo) => {
    const r = await cambiarEstadoPedido(id, "ANULADO", motivo);
    if (!r.ok) alert(r.error);
    recargar();
  };

  const pedidosFiltrados = masRecientesPrimero(pedidos, "id_pedido").filter((pedido) => {
    const texto = busqueda.toLowerCase();

    const coincideBusqueda =
      pedido.cliente.toLowerCase().includes(texto) ||
      (pedido.mina || "").toLowerCase().includes(texto) ||
      pedido.acopio.toLowerCase().includes(texto) ||
      pedido.moneda.toLowerCase().includes(texto);

    const coincideEstado =
      estado === "TODOS" || pedido.estado === estado;

    return coincideBusqueda && coincideEstado;
  });

  const totalPedidos = pedidos.length;

  const pedidosAbiertos = pedidos.filter(
    (pedido) => pedido.estado === "ABIERTO"
  ).length;

  const pedidosProduccion = pedidos.filter(
    (pedido) => pedido.estado === "EN_PRODUCCION"
  ).length;

  const pag = usePaginacion(pedidosFiltrados);

  return (
    <div className="pedidos-page">

      <div className="pedidos-header">
        <div>
          <h1>Pedidos</h1>
        </div>

        <Permiso accion="crear"><button
          className="btn-registrar-pedido"
          onClick={() => navigate("/pedidos/registrar")}
        >
          + Registrar pedido
        </button></Permiso>
      </div>

      {/* BARRA DE BÚSQUEDA Y ESTADO */}

      <div className="pedidos-filtros">

        <div className="campo-busqueda-pedido">

          <span>⌕</span>

          <input
            type="text"
            placeholder="Buscar por cliente, acopio o moneda"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />

        </div>

        <select
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
        >
          <option value="TODOS">Todos los estados</option>
          <option value="ABIERTO">Abierto</option>
          <option value="EN_PRODUCCION">
            En producción
          </option>
          <option value="LISTO">Listo</option>
          <option value="ENTREGADO">Entregado</option>
          <option value="ANULADO">Anulado</option>
        </select>

      </div>

      {/* RESUMEN */}

      <Permiso dato="estadisticas"><div className="pedidos-resumen">

        <div className="resumen-pedido-item">
          <span>Total pedidos</span>
          <strong>{totalPedidos}</strong>
        </div>

        <div className="resumen-pedido-item">
          <span>Abiertos</span>
          <strong>{pedidosAbiertos}</strong>
        </div>

        <div className="resumen-pedido-item">
          <span>En producción</span>
          <strong>{pedidosProduccion}</strong>
        </div>

      </div></Permiso>

      {/* LISTA */}

      <div className="pedidos-lista">

        <BarraListado pag={pag} archivo="pedidos" excel columnas={puedeVerDato("precios") ? columnasExcel : columnasExcel.filter((c) => !COLUMNAS_PRECIO.includes(c.titulo))} />

        <Tabla
          filas={pag.items}
          clave={(p) => p.id_pedido}
          claseFila={(p) => (p.estado === "ANULADO" ? "fila-anulada" : "")}
          vacio={
            <div className="sin-pedidos">
              <h3>No se encontraron pedidos</h3>
              <p>{errorCarga || (cargando ? "" : "Intenta cambiar los filtros de búsqueda.")}</p>
            </div>
          }
          columnas={[
            { titulo: "Pedido", sinSalto: true, fuerte: true, render: (p) => codigoPedido(p.id_pedido) },
            { titulo: "Cliente", render: (p) => <Doble principal={p.cliente} secundario={p.acopio} /> },
            { titulo: "Fecha del pedido", sinSalto: true, render: (p) => formatearFecha(p.fecha_pedido) },
            {
              titulo: "Estado",
              render: (p) => (
                <span className={`estado-pedido estado-${p.estado.toLowerCase()}`}>{formatearEstado(p.estado)}</span>
              ),
            },
            {
              titulo: "Valor total",
              dato: "precios",
              alinear: "der",
              sinSalto: true,
              render: (p) => formatearValor(p.valor_total, p.moneda),
            },
            {
              titulo: "Valor abonado",
              dato: "precios",
              alinear: "der",
              sinSalto: true,
              render: (p) => formatearValor(p.valor_pagado, p.moneda),
            },
          ]}
          acciones={(p) => (
            <>
              <BotonIcono
                icono="ver"
                titulo="Consultar"
                onClick={() => navigate(`/pedidos/consultar/${p.id_pedido}`)}
              />
              <Permiso accion="editar">
                <BotonIcono
                  icono="editar"
                  titulo={tituloEditar(p)}
                  tono="dorado"
                  deshabilitado={p.estado !== "LISTO"}
                  onClick={() => navigate(`/pedidos/editar/${p.id_pedido}`)}
                />
              </Permiso>
              <HistorialEstados
                icono
                titulo={`Historial del pedido #${p.id_pedido}`}
                historial={p.historial || []}
                etiqueta={etiquetaEstadoPedido}
              />
              <BotonAnular
                icono
                entidad="pedido"
                nombre={`el pedido #${p.id_pedido} de ${p.cliente}`}
                deshabilitado={p.estado === "ANULADO"}
                onConfirmar={(m) => anularPedido(p.id_pedido, m)}
              />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
}