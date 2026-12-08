import { validarContrasenaNueva } from "@/shared/utils/validaciones.js";

/**
 * Validación EN VIVO de una contraseña nueva: mientras la persona escribe, cada regla se marca ✓ o ✗ (mínimo 8 caracteres y al
 * menos una letra y un número). Si cumple las dos y aun así hay otro problema (espacios al inicio o final, más de 72 caracteres),
 * se muestra ese aviso debajo. Antes de escribir, las reglas se ven en gris para que sepa qué se le pide.
 */
export function ReglasContrasena({ valor }) {
  const v = String(valor ?? "");
  const escribio = v.length > 0;
  const reglas = [
    { ok: v.length >= 8, texto: "Mínimo 8 caracteres" },
    { ok: /[A-Za-z]/.test(v) && /\d/.test(v), texto: "Al menos una letra y un número" },
  ];
  const otro = reglas.every((r) => r.ok) ? validarContrasenaNueva(v) : "";

  return (
    <>
      <ul className="reglas-clave" aria-live="polite">
        {reglas.map((r) => (
          <li key={r.texto} className={!escribio ? "" : r.ok ? "ok" : "mal"}>
            <span aria-hidden="true">{!escribio ? "○" : r.ok ? "✓" : "✗"}</span> {r.texto}
          </li>
        ))}
      </ul>
      {otro && <span className="err">{otro}</span>}
    </>
  );
}

/** Avisa en vivo si la confirmación coincide (o no) con la contraseña. No muestra nada mientras la confirmación esté vacía. */
export function CoincidenciaContrasena({ clave, confirmacion }) {
  if (!confirmacion) return null;
  return confirmacion === clave ? (
    <span className="clave-coincide" aria-live="polite">✓ Las contraseñas coinciden</span>
  ) : (
    <span className="err" aria-live="polite">Las contraseñas no coinciden</span>
  );
}
