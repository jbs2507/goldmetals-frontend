import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import BotonEliminar from "@/shared/components/BotonEliminar.jsx";
import { etiquetaTipoDocumento } from "@/shared/utils/tiposDocumento.js";
import DocumentosCargados from "@/shared/components/DocumentosCargados.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import Modal from "@/shared/components/Modal.jsx";
import ConvertirEnEmpleado from "@/features/clientes/components/ConvertirEnEmpleado.jsx";
import { usePermisos } from "@/shared/hooks/usePermisos.js";
import { crearEmpleadoDesdeCliente } from "@/features/empleados/services/empleados.js";
import ContratoCliente from "@/features/clientes/components/ContratoCliente.jsx";
import Tabla, { BotonIcono, Doble, InterruptorEstado } from "@/shared/components/Tabla.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { documentoDe } from "@/shared/services/documentos.js";
import {
  cambiarEstadoCliente,
  eliminarCliente as eliminarClienteApi,
} from "@/features/clientes/services/clientes.js";

// Columnas del Excel: lo mismo que se ve en pantalla.
const columnasExcel = [
  { titulo: "Cliente", valor: (c) => c.nombre },
  { titulo: "Tipo de cliente", valor: (c) => (c.tipo_cliente === "JURIDICA" ? "Persona jurídica" : c.tipo_cliente === "NATURAL" ? "Persona natural" : c.tipo_cliente) },
  { titulo: "Tipo de documento", valor: (c) => etiquetaTipoDocumento(c.tipo_documento) },
  { titulo: "Identificación", valor: (c) => c.numero_documento },
  { titulo: "País", valor: (c) => c.pais },
  { titulo: "Teléfono", valor: (c) => c.telefono },
  { titulo: "Correo", valor: (c) => c.correo },
  { titulo: "Estado", valor: (c) => c.estado },
];

export default function Clientes() {
  const navigate = useNavigate();
  const { puede } = usePermisos();

  // Los clientes se leen de la API (base de datos). Si ya se habían cargado, se muestran al instante.
  const { lista: clientes, cargando, error: errorCarga, recargar } = useListaApi("/clientes");
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");
  // Cliente cuyo contrato de colaboración está abierto (se busca en la lista para que siempre tenga los datos al día).
  const [idContrato, setIdContrato] = useState(null);
  const clienteContrato = clientes.find((c) => c.id_cliente === idContrato) || null;

  // Si algo sale mal se avisa con el mensaje del servidor (ej. no se puede eliminar si ya tiene pedidos); luego se relee la lista.
  const conAviso = async (promesa) => {
    const r = await promesa;
    if (!r.ok) alert(r.error);
    recargar();
  };

  // Convierte al cliente en empleado con acceso al sistema (se crea el empleado y su usuario; el cliente se queda como está). Devuelve el
  // resultado para que la ventana muestre el error junto al campo; si salió bien, se va a la lista de empleados con acceso.
  const convertirEnEmpleado = async (c, datos) => {
    const r = await crearEmpleadoDesdeCliente(c.id_cliente, datos);
    if (!r.ok) return r;
    navigate("/empleados?tipo=acceso", {
      state: {
        aviso: r.datos.codigo_enviado
          ? { tipo: "ok", texto: `${c.nombre} ya es empleado con acceso al sistema. Le enviamos un código de confirmación a ${r.datos.correo}: su usuario se activa cuando lo escriba.` }
          : { tipo: "alerta", texto: `${c.nombre} ya es empleado con acceso, pero no se pudo enviar el código a ${r.datos.correo}. Usa «Reenviar código» en su fila cuando el correo esté disponible.` },
      },
    });
    return r;
  };

  const eliminarCliente = (id) => conAviso(eliminarClienteApi(id));

  const cambiarEstado = (id) => conAviso(cambiarEstadoCliente(id));

  const clientesFiltrados = masRecientesPrimero(clientes, "id_cliente").filter((cliente) => {
    const texto = busqueda.toLowerCase();

    const coincideBusqueda =
      cliente.nombre.toLowerCase().includes(texto) ||
      (cliente.numero_documento || "")
        .toLowerCase()
        .includes(texto) ||
      (cliente.correo || "").toLowerCase().includes(texto) ||
      (cliente.telefono || "").includes(texto);

    const coincideEstado =
      estado === "TODOS" ||
      cliente.estado === estado;

    return coincideBusqueda && coincideEstado;
  });

  const pag = usePaginacion(clientesFiltrados);

  return (
    <div className="clientes-page">

      <div className="clientes-header">
        <div>
          <h1>Clientes</h1>
        </div>

        <Permiso accion="crear"><button
          type="button"
          className="btn-registrar-cliente"
          onClick={() =>
            navigate("/clientes/registrar")
          }
        >
          + Registrar cliente
        </button></Permiso>
      </div>

      <div className="clientes-filtros">

        <div className="campo-busqueda-cliente">
          <input
            type="text"
            placeholder="Nombre o identificación tributaria"
            value={busqueda}
            onChange={(e) =>
              setBusqueda(e.target.value)
            }
          />
        </div>

        <div className="campo-filtro-cliente">
          <select
            value={estado}
            onChange={(e) =>
              setEstado(e.target.value)
            }
          >
            <option value="TODOS">
              Todos
            </option>

            <option value="ACTIVO">
              Activo
            </option>

            <option value="INACTIVO">
              Inactivo
            </option>
          </select>
        </div>

      </div>

      <Permiso dato="estadisticas"><div className="clientes-resumen">

        <div className="resumen-cliente-item">
          <span>Total clientes</span>

          <strong>
            {clientes.length}
          </strong>
        </div>

        <div className="resumen-cliente-item">
          <span>Activos</span>

          <strong>
            {
              clientes.filter(
                (cliente) =>
                  cliente.estado === "ACTIVO"
              ).length
            }
          </strong>
        </div>

        <div className="resumen-cliente-item">
          <span>Inactivos</span>

          <strong>
            {
              clientes.filter(
                (cliente) =>
                  cliente.estado === "INACTIVO"
              ).length
            }
          </strong>
        </div>

      </div></Permiso>

      <div className="clientes-lista">

        <BarraListado pag={pag} archivo="clientes" excel columnas={columnasExcel} />

        <Tabla
          filas={pag.items}
          clave={(c) => c.id_cliente}
          vacio={
            <div className="sin-clientes">
              <h3>{cargando ? "Cargando clientes..." : "No se encontraron clientes"}</h3>
              <p>{errorCarga || (cargando ? "" : "Intenta cambiar los filtros de búsqueda.")}</p>
            </div>
          }
          columnas={[
            {
              titulo: "Cliente",
              render: (c) => (
                <Doble
                  principal={c.nombre}
                  secundario={c.tipo_cliente === "JURIDICA" ? "Persona jurídica" : "Persona natural"}
                />
              ),
            },
            {
              titulo: "Documento",
              sinSalto: true,
              render: (c) => (
                <Doble
                  principal={c.numero_documento}
                  secundario={etiquetaTipoDocumento(c.tipo_documento)}
                />
              ),
            },
            {
              titulo: "Contacto",
              render: (c) => <Doble principal={c.telefono || "No registrado"} secundario={c.correo || "Sin correo"} />,
            },
          ]}
          interruptor={{
            render: (c) => (
              <InterruptorEstado
                activo={c.estado === "ACTIVO"}
                nombre={c.nombre}
                onCambiar={() => cambiarEstado(c.id_cliente)}
              />
            ),
          }}
          acciones={(c) => (
            <>
              <BotonIcono
                icono="ver"
                titulo="Consultar"
                onClick={() => navigate(`/clientes/consultar/${c.id_cliente}`)}
              />
              <DocumentosCargados
                icono
                titulo={`Documentos de ${c.nombre}`}
                documentos={[
                  { titulo: "Cámara de Comercio", valor: documentoDe(c, "CAMARA_COMERCIO") },
                  { titulo: "Contrato", valor: documentoDe(c, "CONTRATO") },
                ]}
              />
              <BotonIcono
                icono="contrato"
                titulo="Contrato de colaboración"
                onClick={() => setIdContrato(c.id_cliente)}
              />
              <Permiso accion="editar">
                <BotonIcono
                  icono="editar"
                  titulo="Editar"
                  tono="dorado"
                  onClick={() => navigate(`/clientes/editar/${c.id_cliente}`)}
                />
              </Permiso>
              {c.tipo_cliente === "NATURAL" && puede("crear", "empleados") && puede("crear", "usuarios") && (
                <ConvertirEnEmpleado cliente={c} onConfirmar={(datos) => convertirEnEmpleado(c, datos)} />
              )}
              <BotonEliminar
                icono
                entidad="cliente"
                nombre={c.nombre}
                onConfirmar={() => eliminarCliente(c.id_cliente)}
              />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />

      {clienteContrato && (
        <Modal
          titulo="Contrato de colaboración"
          subtitulo={clienteContrato.nombre}
          ancho={820}
          onCerrar={() => setIdContrato(null)}
        >
          <ContratoCliente cliente={clienteContrato} />
        </Modal>
      )}
    </div>
  );
}