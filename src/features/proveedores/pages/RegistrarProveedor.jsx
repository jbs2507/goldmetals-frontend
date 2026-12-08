import React from "react";
import { useNavigate } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import Proveedores from "./Proveedores.jsx";

import ProveedorForm from "@/features/proveedores/components/ProveedorForm.jsx";
import { crearProveedor } from "@/features/proveedores/services/proveedores.js";
import { avisoDocumentosFallidos, subirDocumentos } from "@/shared/services/documentos.js";

const NOMBRES_DOC = { CAMARA_COMERCIO: "Cámara de Comercio", RUT: "RUT", RUCOM: "RUCOM" };

const RegistrarProveedor = () => {
  const navigate = useNavigate();

  // Guarda en la base de datos. Si el servidor rechaza algo (documento repetido, dato inválido...), se devuelve el
  // resultado para que el formulario muestre el mensaje junto al campo y no se cierre.
  const guardarProveedor = async (datos) => {
    const r = await crearProveedor({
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
      estado: datos.estado || "ACTIVO",
    });
    if (!r.ok) return r;
    // El proveedor ya existe: se suben sus documentos. Si alguno falla, se avisa y se puede volver a cargar desde Editar.
    const fallidos = await subirDocumentos("proveedor", r.datos.id_proveedor, datos.archivos);
    if (fallidos.length) alert(avisoDocumentosFallidos(fallidos, NOMBRES_DOC));
    navigate("/proveedores");
    return r;
  };

  // El registro es una ventana emergente sobre la lista.
  return (
    <>
      <Proveedores />
      <Modal
        titulo="Registrar proveedor"
        subtitulo="Completa los datos y los documentos del proveedor"
        ancho={900}
        onCerrar={() => navigate("/proveedores")}
      >
        <ProveedorForm
          modo="registrar"
          onSubmit={guardarProveedor}
          onCancelar={() => navigate("/proveedores")}
        />
      </Modal>
    </>
  );
};

export default RegistrarProveedor;
