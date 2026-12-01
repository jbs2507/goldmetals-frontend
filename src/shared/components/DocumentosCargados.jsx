import { useState } from "react";
import { createPortal } from "react-dom";
import { descargarArchivo, pdfEjemplo, verArchivo, verArchivoAsync } from "@/shared/utils/documentos.js";
import { bajarDocumento } from "@/shared/services/documentos.js";
import { usePermisos } from "@/shared/hooks/usePermisos.js";
import { Ico } from "./Tabla.jsx";

/**
 * Botón "Documentos" que abre una ventana con los documentos cargados en el registro.
 * Cada documento se puede ver o descargar. Si falta alguno, se marca como pendiente.
 *
 * documentos: [{ titulo: "Factura", valor: "factura.pdf" | File | { id_documento, nombre_archivo } | null }]
 * (el objeto es un documento guardado en la base de datos: Ver y Descargar lo piden al servidor).
 */
export default function DocumentosCargados({
  titulo = "Documentos cargados",
  documentos = [],
  className = "btn-historial-produccion",
  icono = false,
}) {
  const [abierto, setAbierto] = useState(false);
  const { puede } = usePermisos();
  const cargados = documentos.filter((d) => d.valor).length;

  const esRemoto = (d) => !(d.valor instanceof Blob) && typeof d.valor === "object" && Boolean(d.valor.id_documento);
  const nombreDe = (d) => (d.valor instanceof Blob ? d.valor.name : esRemoto(d) ? d.valor.nombre_archivo : String(d.valor));
  const blobDe = (d) => (d.valor instanceof Blob ? d.valor : pdfEjemplo(d.titulo));

  const ver = (d) => {
    if (!esRemoto(d)) return verArchivo(blobDe(d));
    return verArchivoAsync(() => bajarDocumento(d.valor.id_documento)).catch((e) => alert(e.message));
  };
  const descargar = async (d) => {
    if (!esRemoto(d)) return descargarArchivo(blobDe(d), nombreDe(d));
    try {
      descargarArchivo(await bajarDocumento(d.valor.id_documento, { descargar: true }), nombreDe(d));
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <>
      {icono ? (
        <button
          type="button"
          className="ico-btn"
          title={`Documentos (${cargados}/${documentos.length})`}
          aria-label={`Documentos (${cargados} de ${documentos.length})`}
          onClick={() => setAbierto(true)}
        >
          <Ico nombre="clip" />
          <span className="ico-badge">{cargados}</span>
        </button>
      ) : (
        <button type="button" className={className} onClick={() => setAbierto(true)}>
          Documentos ({cargados}/{documentos.length})
        </button>
      )}

      {abierto && createPortal(
        <div className="modal-eliminar-overlay" onClick={() => setAbierto(false)}>
          <div
            className="modal-eliminar modal-historial"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>{titulo}</h3>
            <p>Documentos que se cargaron en este registro.</p>

            <ul className="documentos-cargados-lista">
              {documentos.map((d) => (
                <li key={d.titulo} className="documento-unificado">
                  <div className="documento-unificado-info">
                    <strong>{d.titulo}</strong>
                    <small>{d.valor ? nombreDe(d) : "Pendiente de cargar"}</small>
                  </div>
                  {d.valor && (
                    <div className="documento-acciones">
                      {puede("ver") && (
                        <button type="button" className="btn-doc-accion" onClick={() => ver(d)}>
                          Ver
                        </button>
                      )}
                      {puede("descargar") && (
                        <button
                          type="button"
                          className="btn-doc-accion"
                          onClick={() => descargar(d)}
                        >
                          Descargar
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>

            <div className="modal-eliminar-actions">
              <button type="button" className="btn-modal-cancelar" onClick={() => setAbierto(false)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
