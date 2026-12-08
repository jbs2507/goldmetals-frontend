import { useState } from "react";
import { createPortal } from "react-dom";
import { BotonIcono } from "@/shared/components/Tabla.jsx";

/**
 * Botón (ícono) para que el administrador confirme a mano el correo de un usuario que no puede abrir su bandeja.
 * Abre una ventana de confirmación; al aceptar llama a onConfirmar() y la lista se encarga del resto.
 */
export default function ConfirmarCorreoUsuario({ usuario, onConfirmar }) {
  const [abierto, setAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const confirmar = async () => {
    setEnviando(true);
    try {
      await onConfirmar();
    } finally {
      setEnviando(false);
      setAbierto(false);
    }
  };

  return (
    <>
      <BotonIcono
        icono="check"
        titulo="Confirmar correo y activar"
        tono="dorado"
        onClick={() => setAbierto(true)}
      />

      {abierto && createPortal(
        <div className="modal-eliminar-overlay" onClick={() => !enviando && setAbierto(false)}>
          <div className="modal-eliminar" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Confirmar correo</h3>
            <p>
              ¿Confirmar el correo <strong>{usuario.correo}</strong> de <strong>{usuario.nombre_completo}</strong> sin
              pedirle el código? Su cuenta quedará activa y podrá iniciar sesión.
            </p>
            <div className="modal-eliminar-actions">
              <button type="button" className="btn-modal-cancelar" disabled={enviando} onClick={() => setAbierto(false)}>
                Cancelar
              </button>
              <button type="button" className="btn-modal-confirmar" disabled={enviando} onClick={confirmar}>
                {enviando ? "Confirmando..." : "Sí, confirmar y activar"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
