import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import ProveedorForm from "@/features/proveedores/components/ProveedorForm.jsx";
import { actualizarProveedor as actualizarProveedorApi, obtenerProveedor } from "@/features/proveedores/services/proveedores.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";
import { avisoDocumentosFallidos, subirDocumentos } from "@/shared/services/documentos.js";

const NOMBRES_DOC = { CAMARA_COMERCIO: "Cámara de Comercio", RUT: "RUT", RUCOM: "RUCOM" };

const EditarProveedor = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista;
  // refrescar:false para no pisar lo que la persona ya esté escribiendo.
  const proveedor = useRegistroRapido({
    ruta: "/proveedores",
    idCampo: "id_proveedor",
    id,
    obtener: obtenerProveedor,
    refrescar: false,
  });

  if (proveedor === undefined) {
    return (
      <div className="proveedores-page">
        <div className="sin-proveedores"><h3>Cargando proveedor...</h3></div>
      </div>
    );
  }

  if (!proveedor) {
    return (
      <div className="proveedores-page">
        <div className="sin-proveedores">
          <h3>Proveedor no encontrado</h3>
          <p>No fue posible encontrar la información solicitada.</p>
          <button type="button" className="btn-volver-proveedor" onClick={() => navigate("/proveedores")}>
            ← Volver
          </button>
        </div>
      </div>
    );
  }

  // Si el servidor rechaza algo, se devuelve el resultado para que el formulario muestre el mensaje.
  const actualizarProveedor = async (datos) => {
    const r = await actualizarProveedorApi(proveedor.id_proveedor, {
      tipo_proveedor: datos.tipo_proveedor,
      razon_social: datos.razon_social,
      tipo_documento: datos.tipo_documento,
      numero_documento: datos.numero_documento,
      representante_nombre: datos.representante_nombre,
      representante_correo: datos.representante_correo,
      representante_documento: datos.representante_documento,
      ciudad: datos.ciudad,
      direccion: datos.direccion,
      pais: datos.pais,
      telefono: datos.telefono,
      correo: datos.correo,
      estado: datos.estado,
    });
    if (!r.ok) return r;
    const fallidos = await subirDocumentos("proveedor", proveedor.id_proveedor, datos.archivos);
    if (fallidos.length) alert(avisoDocumentosFallidos(fallidos, NOMBRES_DOC));
    navigate("/proveedores");
    return r;
  };

  return (
    <div className="proveedores-page">

      <div className="proveedores-header">
        <div>
          <h1>
            Editar proveedor
          </h1>
        </div>

        <button
          type="button"
          className="btn-volver-proveedor"
          onClick={() => navigate("/proveedores")}
        >
          ← Volver
        </button>
      </div>

      <ProveedorForm
        modo="editar"
        proveedor={proveedor}
        onSubmit={actualizarProveedor}
        onCancelar={() => navigate("/proveedores")}
      />

    </div>
  );
};

export default EditarProveedor;