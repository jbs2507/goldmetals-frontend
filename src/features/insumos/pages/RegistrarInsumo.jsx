import { useNavigate } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import InsumoPolimetalicoForm from "@/features/insumosPolimetalicos/components/InsumoPolimetalicoForm.jsx";
import Insumos from "./Insumos.jsx";
import { crearMaterial } from "@/shared/services/inventario.js";

// Solo se registran manualmente los materiales polimetálicos: entran a mano y salen con la venta.
// El oro entra con las compras aprobadas y sale con las ventas.
// El registro es una ventana emergente sobre la lista de insumos.
export default function RegistrarInsumo() {
  const navigate = useNavigate();
  const cerrar = () => navigate("/insumos?tipo=polimetalico");

  // Guarda en la base de datos. Si el servidor rechaza algo, el formulario muestra su mensaje y no se cierra.
  const guardarInsumo = async (datos) => {
    const r = await crearMaterial(datos);
    if (r.ok) cerrar();
    return r;
  };

  return (
    <>
      <Insumos />
      <Modal
        titulo="Registrar insumo polimetálico"
        subtitulo="Ingresa los datos del material polimetálico"
        onCerrar={cerrar}
      >
        <InsumoPolimetalicoForm modo="registrar" onGuardar={guardarInsumo} onCancelar={cerrar} />
      </Modal>
    </>
  );
}
