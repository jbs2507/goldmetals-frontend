import { useId } from "react";
import { descargarArchivo, pdfEjemplo, verArchivo, verArchivoAsync } from "@/shared/utils/documentos.js";
import { bajarDocumento } from "@/shared/services/documentos.js";
import { usePermisos } from "@/shared/hooks/usePermisos.js";

/**
 * Selector de documentos reutilizable (Compras, Proveedores, Clientes y Ventas).
 * - "Adjuntar documento" abre el selector de archivos del equipo.
 * - "Ver" y "Descargar" permiten revisar el documento (el administrador debe validarlos).
 * sugerido: documento del mismo proveedor/cliente que ya se cargó antes ({ id_documento, nombre_archivo }); si todavía no hay
 * documento, se ofrece "Usar el anterior" (onUsarSugerido) para traerlo sin volver a cargarlo.
 * value puede ser: un File recién elegido, un documento guardado en la base ({ id_documento, nombre_archivo }: Ver y
 * Descargar lo piden al servidor) o, en los módulos que aún no están conectados, solo el nombre (se usa un PDF de ejemplo).
 */
export default function DocumentoAdjunto({
  titulo,
  descripcion = "Archivo PDF",
  name,
  value,
  onChange,
  accept = ".pdf",
  disabled = false,
  error = "",
  sugerido = null,
  onUsarSugerido,
}) {
  const { puede } = usePermisos();
  const reactId = useId();
  const inputId = `documento-${name}-${reactId.replace(/:/g, "")}`;

  const esArchivo = value instanceof Blob;
  // Documento ya cargado antes (llega solo el nombre del archivo desde el registro guardado).
  const esExistente = typeof value === "string" && value.length > 0;
  // Documento guardado en la base de datos: se pide al servidor al verlo o descargarlo.
  const esRemoto = !esArchivo && value && typeof value === "object" && Boolean(value.id_documento);
  const hayDocumento = esArchivo || esExistente || esRemoto;
  const nombreArchivo = esArchivo ? value.name : esRemoto ? value.nombre_archivo : esExistente ? value : `${titulo}.pdf`;
  const obtenerBlob = () => (esArchivo ? value : pdfEjemplo(titulo));

  const ver = () => {
    if (!esRemoto) return verArchivo(obtenerBlob());
    return verArchivoAsync(() => bajarDocumento(value.id_documento)).catch((e) => alert(e.message));
  };
  const descargar = async () => {
    if (!esRemoto) return descargarArchivo(obtenerBlob(), nombreArchivo);
    try {
      descargarArchivo(await bajarDocumento(value.id_documento, { descargar: true }), nombreArchivo);
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="documento-unificado">
      <div className="documento-unificado-info">
        <strong>{titulo}</strong>
        <small>
          {hayDocumento
            ? `${nombreArchivo}${value && value.reutilizado ? " · traído de un registro anterior" : ""}`
            : disabled
              ? "Sin documento cargado"
              : sugerido && onUsarSugerido
                ? `Ya cargaste uno antes: ${sugerido.nombre_archivo}`
                : descripcion}
        </small>
      </div>

      <div className="documento-acciones">
        {hayDocumento && (
          <>
            {puede("ver") && (
              <button type="button" className="btn-doc-accion" onClick={ver}>
                Ver
              </button>
            )}
            {puede("descargar") && (
              <button
                type="button"
                className="btn-doc-accion"
                onClick={descargar}
              >
                Descargar
              </button>
            )}
          </>
        )}

        {!disabled && !hayDocumento && sugerido && onUsarSugerido && (
          <button type="button" className="btn-doc-accion" onClick={() => onUsarSugerido(sugerido)}>
            Usar el anterior
          </button>
        )}

        {!disabled && (
          <label htmlFor={inputId} className="btn-adjuntar-unificado">
            {hayDocumento ? "Cambiar documento" : "Adjuntar documento"}
            <input id={inputId} type="file" name={name} accept={accept} onChange={onChange} />
          </label>
        )}
      </div>

      {error && <span className="err documento-unificado-error">{error}</span>}
    </div>
  );
}
