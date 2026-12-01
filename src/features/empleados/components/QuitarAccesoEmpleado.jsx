import { useState } from "react";
import { createPortal } from "react-dom";
import { BotonIcono } from "@/shared/components/Tabla.jsx";

/**
 * Botón «Quitar acceso al sistema» de un empleado con acceso. Pide confirmación y, al aceptar, onConfirmar() devuelve { ok, error }:
 * si salió bien, el empleado pasa a la lista de empleados normales y su usuario se elimina; si falló, el mensaje se muestra en la ventana.
 */
export default function QuitarAccesoEmpleado({ empleado, onConfirmar }) {
  const [abierto, setAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const cerrar = () => {
    if (enviando) return;
    setAbierto(false);
    setError("");
  };

  const confirmar = async () => {
    setEnviando(true);
    setError("");
    const r = await onConfirmar();
    setEnviando(false);
    if (r && r.ok === false) return setError(r.error || "No se pudo quitar el acceso");
    setAbierto(false);
  };

  return (
    <>
      <BotonIcono icono="usuarioMenos" titulo="Quitar acceso al sistema" tono="peligro" onClick={() => setAbierto(true)} />

      {abierto &&
        createPortal(
          <div className="modal-eliminar-overlay" onClick={cerrar}>
            <div className="modal-eliminar" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <h3>Quitar acceso al sistema</h3>
              <p>
                <strong>{empleado.nombre_completo}</strong> dejará de poder iniciar sesión: su usuario se eliminará de{" "}
                <strong>Usuarios</strong> y el empleado pasará a la lista de <strong>Empleados</strong> normales, con todos sus datos.
                Si más adelante lo necesita, podrás darle acceso de nuevo.
              </p>
              {error && <span className="err">{error}</span>}
              <div className="modal-eliminar-actions">
                <button type="button" className="btn-modal-cancelar" onClick={cerrar} disabled={enviando}>
                  Cancelar
                </button>
                <button type="button" className="btn-modal-eliminar" onClick={confirmar} disabled={enviando}>
                  {enviando ? "Quitando…" : "Quitar acceso"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
