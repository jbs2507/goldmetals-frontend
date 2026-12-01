import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import BotonAnular from "@/shared/components/BotonAnular.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import Tabla, { BotonIcono, Doble } from "@/shared/components/Tabla.jsx";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { puedeVerDato } from "@/shared/services/permisos.js";
import { anularAbono, etiquetaEstadoAbono, etiquetaMetodoPago, formatearValor } from "@/features/abonos/services/abonos.js";

// En el listado, el tipo muestra cómo va el pago del pedido: "Inicial (90 %)" mientras no se pueda abonar el resto,
// "Saldo (10 %)" apenas se puede abonar el 10 % (la fila con el lápiz de Editar activo), y "100 %" cuando ya se abonó todo.
const pagoCompleto = (a) => a.estado_pedido !== "ANULADO" && Number(a.saldo_pedido) <= 0;
const saldoHabilitado = (a) => Boolean(a.puede_abonar_saldo);
const claveTipo = (a) => (pagoCompleto(a) ? "COMPLETO" : saldoHabilitado(a) ? "SALDO" : "INICIAL");
const TEXTO_TIPO = { INICIAL: "Inicial (90 %)", SALDO: "Saldo (10 %)", COMPLETO: "100 %" };
const tipoTexto = (a) => TEXTO_TIPO[claveTipo(a)];

// Columnas del Excel: lo mismo que se ve en pantalla.
const columnasExcel = [
  { titulo: "Abono", valor: (a) => a.codigo },
  { titulo: "Pedido", valor: (a) => a.codigo_pedido },
  { titulo: "Cliente", valor: (a) => a.cliente },
  { titulo: "Tipo", valor: (a) => tipoTexto(a) },
  { titulo: "Fecha del abono", valor: (a) => formatearFecha(a.fecha_abono) },
  { titulo: "Método de pago", valor: (a) => etiquetaMetodoPago(a.metodo_pago) },
  { titulo: "Cuenta bancaria", valor: (a) => a.cuenta_bancaria || "" },
  { titulo: "Moneda", valor: (a) => a.moneda },
  { titulo: "Valor", valor: (a) => Number(a.valor) },
  { titulo: "10 % pendiente", valor: (a) => saldoTexto(a) },
  { titulo: "Estado", valor: (a) => etiquetaEstadoAbono(a.estado) },
];
// Valor del 10 % que falta por abonar del pedido; si ya no falta nada, el pedido está totalmente pagado.
const saldoTexto = (a) => {
  if (a.estado_pedido === "ANULADO") return "—";
  return Number(a.saldo_pedido) > 0 ? formatearValor(a.saldo_pedido, a.moneda) : "Totalmente pagado";
};
const COLUMNAS_PRECIO = ["Moneda", "Valor", "10 % pendiente"];

export default function Abonos() {
  const navigate = useNavigate();
  const { lista: abonos, cargando, error: errorCarga, recargar } = useListaApi("/abonos");
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");
  const [tipo, setTipo] = useState("TODOS");

  const anular = async (id, motivo) => {
    const r = await anularAbono(id, motivo);
    if (!r.ok) alert(r.error);
    recargar();
  };

  const filtrados = masRecientesPrimero(abonos, "id_abono").filter((a) => {
    const texto = busqueda.trim().toLowerCase();
    const coincide =
      !texto ||
      a.codigo.toLowerCase().includes(texto) ||
      a.codigo_pedido.toLowerCase().includes(texto) ||
      (a.cliente || "").toLowerCase().includes(texto) ||
      (a.cuenta_bancaria || "").toLowerCase().includes(texto);
    return coincide && (estado === "TODOS" || a.estado === estado) && (tipo === "TODOS" || claveTipo(a) === tipo);
  });

  const vigentes = abonos.filter((a) => a.estado === "VIGENTE").length;
  const pag = usePaginacion(filtrados);

  return (
    <div className="pedidos-page">
      <div className="pedidos-header">
        <div>
          <h1>Abonos</h1>
        </div>

        <Permiso accion="crear">
          <button className="btn-registrar-pedido" onClick={() => navigate("/abonos/registrar")}>
            + Registrar abono
          </button>
        </Permiso>
      </div>

      <p className="nota-insumo-automatico">
        El abono inicial (90 %) se crea solo con el pedido. El 10 % se habilita con Editar apenas Producción deja el pedido en Listo.
      </p>

      <div className="pedidos-filtros">
        <div className="campo-busqueda-pedido">
          <span>⌕</span>
          <input type="text" placeholder="Buscar por código, pedido, cliente o cuenta" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>

        <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="TODOS">Todos los tipos</option>
          <option value="INICIAL">Inicial (90 %)</option>
          <option value="SALDO">Saldo (10 %)</option>
          <option value="COMPLETO">100 %</option>
        </select>

        <select value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="TODOS">Todos los estados</option>
          <option value="VIGENTE">Vigente</option>
          <option value="ANULADO">Anulado</option>
        </select>
      </div>

      <Permiso dato="estadisticas">
        <div className="pedidos-resumen">
          <div className="resumen-pedido-item">
            <span>Total abonos</span>
            <strong>{abonos.length}</strong>
          </div>
          <div className="resumen-pedido-item">
            <span>Vigentes</span>
            <strong>{vigentes}</strong>
          </div>
          <div className="resumen-pedido-item">
            <span>Anulados</span>
            <strong>{abonos.length - vigentes}</strong>
          </div>
        </div>
      </Permiso>

      <div className="pedidos-lista">
        <BarraListado
          pag={pag}
          archivo="abonos"
          excel
          columnas={puedeVerDato("precios") ? columnasExcel : columnasExcel.filter((c) => !COLUMNAS_PRECIO.includes(c.titulo))}
        />

        <Tabla
          filas={pag.items}
          clave={(a) => a.id_abono}
          claseFila={(a) => (a.estado === "ANULADO" ? "fila-anulada" : "")}
          vacio={
            <div className="sin-pedidos">
              <h3>{cargando ? "Cargando abonos..." : "No se encontraron abonos"}</h3>
              <p>{errorCarga || (cargando ? "" : abonos.length === 0 ? "Los abonos aparecen al registrar un pedido o al abonar su saldo." : "Intenta cambiar los filtros de búsqueda.")}</p>
            </div>
          }
          columnas={[
            { titulo: "Abono", sinSalto: true, fuerte: true, render: (a) => a.codigo },
            { titulo: "Pedido", render: (a) => <Doble principal={a.codigo_pedido} secundario={a.cliente} /> },
            { titulo: "Tipo", sinSalto: true, render: (a) => tipoTexto(a) },
            { titulo: "Fecha del abono", sinSalto: true, render: (a) => formatearFecha(a.fecha_abono) },
            { titulo: "Método", sinSalto: true, render: (a) => etiquetaMetodoPago(a.metodo_pago) },
            { titulo: "Cuenta", sinSalto: true, render: (a) => a.cuenta_bancaria || "—" },
            {
              titulo: "Valor (10 %)",
              dato: "precios",
              alinear: "der",
              sinSalto: true,
              render: (a) => (Number(a.saldo_pedido) > 0 || a.estado_pedido === "ANULADO" ? saldoTexto(a) : <strong className="texto-pagado">Totalmente pagado</strong>),
            },
            {
              titulo: "Estado",
              render: (a) => (a.estado === "ANULADO" ? <span className="estado-insumo-unificado inactivo">ANULADO</span> : "Vigente"),
            },
          ]}
          acciones={(a) => (
            <>
              <BotonIcono icono="ver" titulo="Consultar" onClick={() => navigate(`/abonos/consultar/${a.id_abono}`)} />
              <Permiso accion="editar">
                <BotonIcono
                  icono="editar"
                  titulo={a.puede_abonar_saldo ? "Editar: registrar el 10 %" : "Disponible cuando Producción deje el pedido en Listo y falte el 10 %"}
                  tono="dorado"
                  deshabilitado={!a.puede_abonar_saldo}
                  onClick={() => navigate(`/abonos/registrar?pedido=${a.id_pedido}&editar=1`)}
                />
              </Permiso>
              <BotonAnular
                icono
                entidad="abono"
                nombre={`el abono ${a.codigo}`}
                deshabilitado={a.estado === "ANULADO" || a.tipo_abono === "INICIAL" || ["ENTREGADO", "ANULADO"].includes(a.estado_pedido)}
                onConfirmar={(m) => anular(a.id_abono, m)}
              />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
}
