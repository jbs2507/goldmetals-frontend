import React from "react";
import { useNavigate } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import Compras from "./Compras.jsx";
import CompraForm from "@/features/compras/components/CompraForm.jsx";
import { aApi, crearCompra, NOMBRES_DOC_COMPRA } from "@/features/compras/services/compras.js";
import { avisoDocumentosFallidos, subirDocumentos } from "@/shared/services/documentos.js";

const RegistrarCompra = () => {
  const navigate = useNavigate();

  // Guarda en la base de datos. Si el servidor rechaza algo, se devuelve el resultado para que el formulario
  // muestre el mensaje junto al campo y no se cierre.
  const registrarCompra = async (datosCompra) => {
    const r = await crearCompra(aApi(datosCompra));
    if (!r.ok) return r;
    // La compra ya existe (y su oro ya está en Insumos): se vuelve a la lista de inmediato. Subir los PDF (hasta 5 MB cada uno,
    // hacia la base en la nube) es lo que más tarda, así que sigue por detrás y la lista se actualiza sola al terminar.
    // Si alguno falla, se avisa y se puede cargar desde Editar.
    const archivos = datosCompra.archivos || [];
    if (archivos.length) {
      subirDocumentos("compra", r.datos.id_compra, archivos)
        .then((fallidos) => {
          if (fallidos.length) alert(avisoDocumentosFallidos(fallidos, NOMBRES_DOC_COMPRA));
        })
        .catch(() => alert("La compra se guardó, pero no se pudieron subir los documentos. Puedes cargarlos desde Editar."));
    }
    navigate("/compras");
    return r;
  };

  // El registro es una ventana emergente sobre la lista.
  return (
    <>
      <Compras />
      <Modal
        titulo="Registrar compra"
        subtitulo="Completa los datos de la compra"
        ancho={1040}
        onCerrar={() => navigate("/compras")}
      >
        <CompraForm
          onSubmit={registrarCompra}
          onCancel={() => navigate("/compras")}
        />
      </Modal>
    </>
  );
};

export default RegistrarCompra;
