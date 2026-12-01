import BotonAnular from "@/shared/components/BotonAnular.jsx";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import CompraFiltros from "@/features/compras/components/CompraFiltros.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import Tabla, { BotonIcono, Doble } from "@/shared/components/Tabla.jsx";
import DocumentosCargados from "@/shared/components/DocumentosCargados.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { documentoDe } from "@/shared/services/documentos.js";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { cambiarEstadoCompra, formatoValorCompra } from "@/features/compras/services/compras.js";

// Texto de la ley (o leyes) de una compra: "24k", o "24k +1" si la compra tiene más de una línea.
const leyesDeCompra = (c) => {
  const nombres = [...new Set((c.detalles || []).map((d) => d.ley_nombre).filter(Boolean))];
  if (nombres.length === 0) return "—";
  return nombres.length === 1 ? nombres[0] : `${nombres[0]} +${nombres.length - 1}`;
};

// Precio unitario de la compra en su moneda ("—" si no hay líneas; "Varios" si las líneas tienen precios distintos).
const precioDeCompra = (c) => {
  const precios = [...new Set((c.detalles || []).map((d) => Number(d.precio_unitario)).filter((n) => Number.isFinite(n)))];
  if (precios.length === 0) return "—";
  if (precios.length > 1) return "Varios";
  return formatoValorCompra(precios[0], c.moneda);
};

const Compras = () => {
  const navigate = useNavigate();

  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");

  // Las compras se leen de la API (base de datos). Si ya se habían cargado, se muestran al instante.
  const { lista: compras, cargando, error: errorCarga, recargar } = useListaApi("/compras");

  /*
   * FILTRAR COMPRAS
   */
  const comprasFiltradas = masRecientesPrimero(compras, "id_compra").filter((compra) => {
    const texto = busqueda.toLowerCase();

    const coincideBusqueda =
      compra.proveedor.toLowerCase().includes(texto) ||
      compra.acopio.toLowerCase().includes(texto) ||
      formatearFecha(compra.fecha_compra).toLowerCase().includes(texto) ||
      compra.moneda.toLowerCase().includes(texto) ||
      leyesDeCompra(compra).toLowerCase().includes(texto);

    const coincideEstado =
      estado === "" || compra.estado === estado;

    return coincideBusqueda && coincideEstado;
  });

  /*
   * CONSULTAR COMPRA
   */
  const consultarCompra = (compra) => {
    navigate(`/compras/consultar/${compra.id_compra}`);
  };

  /*
   * EDITAR COMPRA
   */
  const editarCompra = (compra) => {
    navigate(`/compras/editar/${compra.id_compra}`);
  };

  // Anular pide el motivo; si el servidor lo rechaza se avisa con su mensaje. Luego se relee la lista.
  const anularCompra = async (compra, motivo) => {
    const r = await cambiarEstadoCompra(compra.id_compra, "ANULADA", motivo);
    if (!r.ok) alert(r.error);
    recargar();
  };

  const pag = usePaginacion(comprasFiltradas);

  return (
    <div className="compras-page">

      {/* ENCABEZADO */}
      <div className="compras-header">
        <div>
          <h1>Compras</h1>
        </div>

        <Permiso accion="crear"><button
          type="button"
          className="btn-registrar-compra"
          onClick={() => navigate("/compras/registrar")}
        >
          + Registrar compra
        </button></Permiso>
      </div>

      {/* FILTROS */}
      <CompraFiltros
        busqueda={busqueda}
        setBusqueda={setBusqueda}
        estado={estado}
        setEstado={setEstado}
      />

      {/* RESUMEN */}
      <Permiso dato="estadisticas"><div className="compras-resumen">

        <div className="resumen-item">
          <span>Total de compras</span>

          <strong>
            {compras.length}
          </strong>
        </div>

        <div className="resumen-item">
          <span>Registradas</span>

          <strong>
            {
              compras.filter(
                (compra) =>
                  compra.estado === "REGISTRADA"
              ).length
            }
          </strong>
        </div>

        <div className="resumen-item">
          <span>Aprobadas</span>

          <strong>
            {
              compras.filter(
                (compra) =>
                  compra.estado === "APROBADA"
              ).length
            }
          </strong>
        </div>

      </div></Permiso>

      {/* LISTADO DE COMPRAS */}
      <div className="compras-lista">

        <BarraListado pag={pag} archivo="compras" />

        <Tabla
          filas={pag.items}
          clave={(c) => c.id_compra}
          claseFila={(c) => (c.estado === "ANULADA" ? "fila-anulada" : "")}
          vacio={
            <div className="sin-compras">
              <h3>{cargando ? "Cargando compras..." : "No se encontraron compras"}</h3>
              <p>{errorCarga || (cargando ? "" : "Intenta realizar otra búsqueda.")}</p>
            </div>
          }
          columnas={[
            { titulo: "N.°", fuerte: true, sinSalto: true, render: (c) => `#${c.id_compra}` },
            { titulo: "Fecha", sinSalto: true, render: (c) => formatearFecha(c.fecha_compra) },
            { titulo: "Proveedor", render: (c) => c.proveedor },
            { titulo: "Acopio", render: (c) => c.acopio },
            { titulo: "Ley", sinSalto: true, render: (c) => leyesDeCompra(c) },
            {
              titulo: "Precio unitario",
              dato: "precios",
              alinear: "der",
              sinSalto: true,
              render: (c) => precioDeCompra(c),
            },
            {
              titulo: "Valor total",
              dato: "precios",
              alinear: "der",
              sinSalto: true,
              render: (c) => (
                <>
                  {formatoValorCompra(c.valor_total, c.moneda)}
                  <span className="tabla-moneda">{c.moneda}</span>
                </>
              ),
            },
            {
              titulo: "Estado",
              render: (c) => <span className={`estado estado-${c.estado.toLowerCase()}`}>{c.estado}</span>,
            },
          ]}
          acciones={(c) => (
            <>
              <BotonIcono icono="ver" titulo="Consultar" onClick={() => consultarCompra(c)} />
              <DocumentosCargados
                icono
                titulo={`Documentos de la compra #${c.id_compra}`}
                documentos={[
                  { titulo: "Certificado de origen", valor: documentoDe(c, "CERTIFICADO_ORIGEN") },
                  { titulo: "Resultado de laboratorio", valor: documentoDe(c, "RESULTADO_LABORATORIO") },
                  { titulo: "Factura", valor: documentoDe(c, "FACTURA") },
                ]}
              />
              <Permiso accion="editar">
                <BotonIcono
                  icono="editar"
                  titulo="Editar"
                  tono="dorado"
                  deshabilitado={c.estado === "ANULADA"}
                  onClick={() => editarCompra(c)}
                />
              </Permiso>
              <BotonAnular
                icono
                entidad="compra"
                nombre={`la compra #${c.id_compra}`}
                deshabilitado={c.estado === "ANULADA"}
                onConfirmar={(m) => anularCompra(c, m)}
              />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
};

export default Compras;