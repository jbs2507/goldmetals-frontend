import { useNavigate, useSearchParams } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import Abonos from "./Abonos.jsx";
import AbonoForm from "@/features/abonos/components/AbonoForm.jsx";
import { crearAbono } from "@/features/abonos/services/abonos.js";
import { subirDocumentos } from "@/shared/services/documentos.js";

export default function RegistrarAbono() {
  const navigate = useNavigate();
  const [params] = useSearchParams(); // /abonos/registrar?pedido=5 llega con el pedido ya elegido
  const desdeEditar = params.get("editar") === "1"; // el botón Editar de la lista abre este mismo formulario para el 10 %

  const guardarAbono = async ({ comprobante, ...datos }) => {
    const r = await crearAbono(datos);
    if (!r.ok) return r;

    // El abono ya existe: se sube su comprobante. Si falla, se puede volver a cargar desde Consultar abono.
    if (comprobante) {
      const fallidos = await subirDocumentos("abono", r.datos.id_abono, [{ tipo: "COMPROBANTE_PAGO", archivo: comprobante }]);
      if (fallidos.length) {
        alert(`El abono se guardó, pero el comprobante no se pudo subir: ${fallidos[0].error}\n\nPuedes volver a cargarlo desde Consultar abono.`);
      }
    }
    navigate("/abonos");
    return r;
  };

  // El registro es una ventana emergente sobre la lista.
  return (
    <>
      <Abonos />
      <Modal
        titulo={desdeEditar ? "Editar abono: pago del 10 %" : "Registrar abono"}
        subtitulo={desdeEditar ? "El pedido ya está listo: registra el 10 % restante y adjunta el comprobante" : "Abona el saldo de un pedido y adjunta el comprobante"}         ancho={760}
        onCerrar={() => navigate("/abonos")}>
        <AbonoForm pedidoInicial={params.get("pedido") || ""} onGuardar={guardarAbono} onCancelar={() => navigate("/abonos")} />
      </Modal>
    </>
  );
}
