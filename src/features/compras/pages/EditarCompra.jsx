import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import CompraForm from "@/features/compras/components/CompraForm.jsx";
import {
  actualizarCompra as actualizarCompraApi,
  aApi,
  aFormulario,
  NOMBRES_DOC_COMPRA,
  obtenerCompra,
} from "@/features/compras/services/compras.js";
import { avisoDocumentosFallidos, subirDocumentos } from "@/shared/services/documentos.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

const EditarCompra = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista;
  // refrescar:false para no pisar lo que la persona ya esté escribiendo.
  const compra = useRegistroRapido({
    ruta: "/compras",
    idCampo: "id_compra",
    id,
    obtener: obtenerCompra,
    refrescar: false,
  });

  if (compra === undefined) {
    return (
      <div className="compras-page">
        <div className="sin-compras"><h3>Cargando compra...</h3></div>
      </div>
    );
  }

  if (!compra || compra.estado === "ANULADA") {
    return (
      <div className="compras-page">
        <div className="sin-compras">
          <h3>{compra ? "Una compra anulada no se puede editar" : "Compra no encontrada"}</h3>
          <p>{compra ? "Las compras anuladas quedan solo para consulta." : "No fue posible encontrar la información solicitada."}</p>
          <button
            type="button"
            className="btn-volver-compra"
            onClick={() => navigate(compra ? `/compras/consultar/${compra.id_compra}` : "/compras")}
          >
            ← Volver
          </button>
        </div>
      </div>
    );
  }

  // Si el servidor rechaza algo, se devuelve el resultado para que el formulario muestre el mensaje.
  const actualizarCompra = async (datosCompra) => {
    const r = await actualizarCompraApi(compra.id_compra, aApi(datosCompra));
    if (!r.ok) return r;
    const fallidos = await subirDocumentos("compra", compra.id_compra, datosCompra.archivos);
    if (fallidos.length) alert(avisoDocumentosFallidos(fallidos, NOMBRES_DOC_COMPRA));
    navigate(`/compras/consultar/${compra.id_compra}`);
    return r;
  };

  return (
    <div className="compras-page">

      {/* ENCABEZADO */}
      <div className="compras-header">
        <div>
          <h1>
            Editar compra #{compra.id_compra}
          </h1>
        </div>

        <button
          type="button"
          className="btn-volver-compra"
          onClick={() =>
            navigate(`/compras/consultar/${compra.id_compra}`)
          }
        >
          ← Volver
        </button>
      </div>

      {/* FORMULARIO */}
      <CompraForm
        compraInicial={aFormulario(compra)}
        onSubmit={actualizarCompra}
        onCancel={() =>
          navigate(`/compras/consultar/${compra.id_compra}`)
        }
      />

    </div>
  );
};

export default EditarCompra;
