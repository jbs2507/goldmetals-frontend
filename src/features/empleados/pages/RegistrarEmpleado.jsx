import { useNavigate, useSearchParams } from "react-router-dom";
import Modal from "@/shared/components/Modal.jsx";
import EmpleadoForm from "@/features/empleados/components/EmpleadoForm.jsx";
import Empleados from "./Empleados.jsx";
import { crearEmpleado } from "@/features/empleados/services/empleados.js";

// El registro es una ventana emergente sobre la lista de empleados.
export default function RegistrarEmpleado() {
  const navigate = useNavigate();
  // ?tipo=acceso: se registra un empleado con acceso al sistema (se le crea su usuario).
  const [params] = useSearchParams();
  const conAcceso = params.get("tipo") === "acceso";

  const volverEmpleados = (aviso) => {
    navigate(conAcceso ? "/empleados?tipo=acceso" : "/empleados", { replace: true, state: aviso ? { aviso } : null });
  };

  // Guarda en la base de datos. Si el servidor rechaza algo (documento repetido, dato inválido...),
  // se devuelve el resultado para que el formulario muestre el mensaje y no se cierre.
  const manejarRegistro = async (datos) => {
    const r = await crearEmpleado({
      ...datos,
      ...(conAcceso ? { con_acceso: true } : {}),
      fecha_finalizacion: datos.fecha_finalizacion || null,
      estado: datos.estado || "ACTIVO",
    });
    if (r.ok) {
      // Con acceso: se le envió un código al correo y su usuario queda inactivo hasta que lo escriba.
      volverEmpleados(
        conAcceso
          ? r.datos.codigo_enviado
            ? { tipo: "ok", texto: `Empleado registrado. Le enviamos un código de confirmación a ${r.datos.correo}: su usuario se activa cuando lo escriba.` }
            : { tipo: "alerta", texto: `Empleado registrado, pero no se pudo enviar el código a ${r.datos.correo}. Usa «Reenviar código» en su fila cuando el correo esté disponible.` }
          : null
      );
    }
    return r;
  };

  return (
    <>
      <Empleados />
      <Modal
        titulo={conAcceso ? "Registrar empleado con acceso al sistema" : "Registrar empleado"}
        subtitulo={conAcceso ? "Se creará su usuario y se le enviará un código para confirmar su correo" : "Completa los datos correspondientes al empleado"}
        ancho={760}
        onCerrar={() => volverEmpleados()}
      >
        <EmpleadoForm conAcceso={conAcceso} onSubmit={manejarRegistro} onCancel={() => volverEmpleados()} />
      </Modal>
    </>
  );
}
