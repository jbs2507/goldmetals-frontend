import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import ProveedorFiltros from "@/features/proveedores/components/ProveedorFiltros.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import Tabla, { BotonIcono, Doble, InterruptorEstado } from "@/shared/components/Tabla.jsx";
import DocumentosCargados from "@/shared/components/DocumentosCargados.jsx";
import BotonEliminar from "@/shared/components/BotonEliminar.jsx";
import { etiquetaTipoDocumento } from "@/shared/utils/tiposDocumento.js";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { documentoDe } from "@/shared/services/documentos.js";
import {
  cambiarEstadoProveedor,
  eliminarProveedor as eliminarProveedorApi,
} from "@/features/proveedores/services/proveedores.js";

const Proveedores = () => {
  const navigate = useNavigate();

  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");

  // Los proveedores se leen de la API (base de datos). Si ya se habían cargado, se muestran al instante.
  const { lista: proveedores, cargando, error: errorCarga, recargar } = useListaApi("/proveedores");

  // Si algo sale mal se avisa con el mensaje del servidor (ej. no se puede eliminar si ya tiene compras); luego se relee la lista.
  const conAviso = async (promesa) => {
    const r = await promesa;
    if (!r.ok) alert(r.error);
    recargar();
  };

  const eliminarProveedor = (proveedor) => conAviso(eliminarProveedorApi(proveedor.id_proveedor));

  const cambiarEstado = (proveedor) => conAviso(cambiarEstadoProveedor(proveedor.id_proveedor));

  const proveedoresFiltrados = masRecientesPrimero(proveedores, "id_proveedor").filter(
    (proveedor) => {
      const texto = busqueda.toLowerCase();

      const coincideBusqueda =
        proveedor.razon_social
          .toLowerCase()
          .includes(texto) ||
        (proveedor.numero_documento || "")
          .toLowerCase()
          .includes(texto);

      const coincideEstado =
        estado === "" ||
        proveedor.estado === estado;

      return coincideBusqueda && coincideEstado;
    }
  );

  const consultarProveedor = (proveedor) => {
    navigate(
      `/proveedores/consultar/${proveedor.id_proveedor}`
    );
  };

  const editarProveedor = (proveedor) => {
    navigate(
      `/proveedores/editar/${proveedor.id_proveedor}`
    );
  };

  const pag = usePaginacion(proveedoresFiltrados);

  return (
    <div className="proveedores-page">
      <div className="proveedores-header">
        <div>
          <h1>Proveedores</h1>
        </div>

        <Permiso accion="crear"><button
          type="button"
          className="btn-registrar-proveedor"
          onClick={() =>
            navigate("/proveedores/registrar")
          }
        >
          + Registrar proveedor
        </button></Permiso>
      </div>

      <ProveedorFiltros
        busqueda={busqueda}
        setBusqueda={setBusqueda}
        estado={estado}
        setEstado={setEstado}
      />

      <Permiso dato="estadisticas"><div className="proveedores-resumen">
        <div className="resumen-proveedor-item">
          <span>Total de proveedores</span>

          <strong>
            {proveedores.length}
          </strong>
        </div>

        <div className="resumen-proveedor-item">
          <span>Activos</span>

          <strong>
            {
              proveedores.filter(
                (proveedor) =>
                  proveedor.estado === "ACTIVO"
              ).length
            }
          </strong>
        </div>

        <div className="resumen-proveedor-item">
          <span>Inactivos</span>

          <strong>
            {
              proveedores.filter(
                (proveedor) =>
                  proveedor.estado === "INACTIVO"
              ).length
            }
          </strong>
        </div>
      </div></Permiso>

      <div className="proveedores-lista">

        <BarraListado pag={pag} archivo="proveedores" />

        <Tabla
          filas={pag.items}
          clave={(p) => p.id_proveedor}
          vacio={
            <div className="sin-proveedores">
              <h3>{cargando ? "Cargando proveedores..." : "No se encontraron proveedores"}</h3>
              <p>{errorCarga || (cargando ? "" : "Intenta realizar otra búsqueda.")}</p>
            </div>
          }
          columnas={[
            {
              titulo: "Proveedor",
              render: (p) => (
                <Doble
                  principal={p.razon_social}
                  secundario={p.tipo_proveedor === "JURIDICA" ? "Persona jurídica" : "Persona natural"}
                />
              ),
            },
            {
              titulo: "Documento",
              sinSalto: true,
              render: (p) => (
                <Doble principal={p.numero_documento || "Sin documento"} secundario={etiquetaTipoDocumento(p.tipo_documento)} />
              ),
            },
          ]}
          interruptor={{
            render: (p) => (
              <InterruptorEstado
                activo={p.estado === "ACTIVO"}
                nombre={p.razon_social}
                onCambiar={() => cambiarEstado(p)}
              />
            ),
          }}
          acciones={(p) => (
            <>
              <BotonIcono icono="ver" titulo="Consultar" onClick={() => consultarProveedor(p)} />
              <DocumentosCargados
                icono
                titulo={`Documentos de ${p.razon_social}`}
                documentos={[
                  { titulo: "Cámara de Comercio", valor: documentoDe(p, "CAMARA_COMERCIO") },
                  { titulo: "RUT", valor: documentoDe(p, "RUT") },
                  { titulo: "RUCOM", valor: documentoDe(p, "RUCOM") },
                ]}
              />
              <Permiso accion="editar">
                <BotonIcono icono="editar" titulo="Editar" tono="dorado" onClick={() => editarProveedor(p)} />
              </Permiso>
              <BotonEliminar
                icono
                entidad="proveedor"
                nombre={p.razon_social}
                onConfirmar={() => eliminarProveedor(p)}
              />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
};

export default Proveedores;