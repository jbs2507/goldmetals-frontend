import { useNavigate } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import Pedidos from "./Pedidos.jsx";
import PedidoForm from "@/features/pedidos/components/PedidoForm.jsx";
import { crearPedido } from "@/features/pedidos/services/pedidos.js";
import { avisoDocumentosFallidos, subirDocumentos } from "@/shared/services/documentos.js";

export default function RegistrarPedido() {
  const navigate = useNavigate();

  // Guarda en la base de datos. Si el servidor rechaza algo, se devuelve el resultado para que el formulario
  // muestre el mensaje y no se cierre. La producción se crea sola en el servidor (una orden por producto).
  const guardarPedido = async (datos) => {
    const r = await crearPedido({
      ...datos,
      pagos: datos.pagos.map(({ comprobante, ...pago }) => pago), // los archivos suben aparte, cuando el pago ya existe
    });
    if (!r.ok) return r;

    // El pedido ya existe, con su abono inicial (90 %): se suben los comprobantes de sus abonos. Si alguno falla, se avisa.
    const fallidos = [];
    await Promise.all(
      datos.pagos.map(async ({ comprobante }, i) => {
        const abono = r.datos.abonos[i];
        if (!comprobante || !abono) return;
        fallidos.push(...(await subirDocumentos("abono", abono.id_abono, [{ tipo: "COMPROBANTE_PAGO", archivo: comprobante }])));
      })
    );
    if (fallidos.length) alert(avisoDocumentosFallidos(fallidos, { COMPROBANTE_PAGO: "Comprobante de pago" }));

    navigate("/pedidos");
    return r;
  };

  // El registro es una ventana emergente sobre la lista.
  return (
    <>
      <Pedidos />
      <Modal
        titulo="Registrar pedido"
        subtitulo="Completa los datos, el detalle y el abono inicial (90 %) del pedido"
        ancho={1040}
        onCerrar={() => navigate("/pedidos")}
      >
        <PedidoForm
          modo="registrar"
          onGuardar={guardarPedido}
          onCancelar={() => navigate("/pedidos")}
        />
      </Modal>
    </>
  );
}
