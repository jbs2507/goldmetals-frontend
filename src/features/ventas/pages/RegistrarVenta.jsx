import { useNavigate } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import Ventas from "./Ventas.jsx";
import VentaForm from "@/features/ventas/components/VentaForm.jsx";
import { aApi, crearVenta, NOMBRES_DOC_VENTA } from "@/features/ventas/services/ventas.js";
import { avisoDocumentosFallidos, subirDocumentos } from "@/shared/services/documentos.js";
import { ultimaRespuesta } from "@/shared/services/api.js";

export default function RegistrarVenta() {
  const navigate = useNavigate();
  // La venta sale de un pedido (LISTO o ENTREGADO y pagado al 100 %).

  // Guarda en la base de datos. Si el servidor rechaza algo (falta de existencias, dato inválido...), se devuelve el
  // resultado para que el formulario muestre el mensaje junto al campo y no se cierre.
  const manejarRegistro = async (datos) => {
    const r = await crearVenta(
      aApi(datos, { clientes: ultimaRespuesta("/clientes") || [], minas: ultimaRespuesta("/catalogos/minas") || [] })
    );
    if (!r.ok) return r;
    // La venta ya existe: se suben sus documentos. Si alguno falla, se avisa y se puede cargar desde Editar.
    const fallidos = await subirDocumentos("venta", r.datos.id_venta, datos.archivos);
    if (fallidos.length) alert(avisoDocumentosFallidos(fallidos, NOMBRES_DOC_VENTA));
    navigate("/ventas");
    return r;
  };

  // El registro es una ventana emergente sobre la lista.
  return (
    <>
      <Ventas />
      <Modal
        titulo="Registrar venta"
        subtitulo="Completa los datos de la venta"
        ancho={1040}
        onCerrar={() => navigate("/ventas")}
      >
        <VentaForm
          onSubmit={manejarRegistro}
          onCancel={() => navigate("/ventas")}
        />
      </Modal>
    </>
  );
}
