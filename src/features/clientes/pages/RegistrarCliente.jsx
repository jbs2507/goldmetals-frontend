import { useNavigate } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import Clientes from "./Clientes.jsx";
import ClienteForm from "@/features/clientes/components/ClienteForm.jsx";
import { crearCliente } from "@/features/clientes/services/clientes.js";
import { avisoDocumentosFallidos, subirDocumentos } from "@/shared/services/documentos.js";

const NOMBRES_DOC = { CAMARA_COMERCIO: "Cámara de Comercio", CONTRATO: "Contrato" };

export default function RegistrarCliente() {
  const navigate = useNavigate();

  // Guarda en la base de datos. Si el servidor rechaza algo (documento repetido, dato inválido...), se devuelve el
  // resultado para que el formulario muestre el mensaje junto al campo y no se cierre.
  const handleGuardar = async (datos) => {
    const r = await crearCliente({
      tipo_cliente: datos.tipo_cliente,
      nombre: datos.nombre,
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
    // El cliente ya existe: se suben sus documentos. Si alguno falla, se avisa.
    const fallidos = await subirDocumentos("cliente", r.datos.id_cliente, datos.archivos);
    if (fallidos.length) alert(avisoDocumentosFallidos(fallidos, NOMBRES_DOC));
    navigate("/clientes");
    return r;
  };

  // El registro es una ventana emergente sobre la lista.
  return (
    <>
      <Clientes />
      <Modal
        titulo="Registrar cliente"
        subtitulo="Completa la información y los documentos legales del cliente"
        ancho={1040}
        onCerrar={() => navigate("/clientes")}
      >
        <ClienteForm
          onGuardar={handleGuardar}
          onCancelar={() => navigate("/clientes")}
        />
      </Modal>
    </>
  );
}
