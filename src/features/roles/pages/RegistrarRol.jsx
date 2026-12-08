import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import Roles from "./Roles.jsx";
import RolForm from "@/features/roles/components/RolForm.jsx";
import { crearRol } from "@/shared/services/permisos.js";

export default function RegistrarRol() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const guardar = async (datos) => {
    const r = await crearRol(datos);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    navigate("/roles");
  };

  // El registro es una ventana emergente sobre la lista.
  return (
    <>
      <Roles />
      <Modal
        titulo="Registrar rol"
        subtitulo="Define el nombre del rol y sus permisos"
        ancho={1040}
        onCerrar={() => navigate("/roles")}
      >
        <RolForm modo="registrar" onGuardar={guardar} onCancelar={() => navigate("/roles")} error={error} />
      </Modal>
    </>
  );
}
