import { descargarExcel } from "@/shared/utils/listados.js";
import { usePermisos } from "@/shared/hooks/usePermisos.js";

/** Barra superior: conteo de resultados y descarga a Excel. */
export function BarraListado({ pag, archivo = "listado", excel = false, columnas = null }) {
  const { puede } = usePermisos();
  return (
    <div className="barra-listado">
      <span>
        {pag.cantidad === 0
          ? "Sin resultados"
          : `Mostrando ${pag.desde}–${pag.hasta} de ${pag.cantidad}`}
      </span>
      {excel && puede("descargar") && (
      <button
        type="button"
        className="btn-descargar"
        disabled={pag.cantidad === 0}
        onClick={() => descargarExcel(pag.todos, archivo, columnas)}
      >
        ↓ Descargar Excel
      </button>
      )}
    </div>
  );
}

/** Controles de paginación. */
export function Paginador({ pag }) {
  if (pag.total <= 1) return null;
  const paginas = Array.from({ length: pag.total }, (_, i) => i + 1);
  return (
    <nav className="paginador" aria-label="Paginación">
      <button type="button" disabled={pag.pagina === 1} onClick={() => pag.setPagina(pag.pagina - 1)}>
        Anterior
      </button>
      {paginas.map((p) => (
        <button
          type="button"
          key={p}
          className={p === pag.pagina ? "on" : ""}
          onClick={() => pag.setPagina(p)}
        >
          {p}
        </button>
      ))}
      <button type="button" disabled={pag.pagina === pag.total} onClick={() => pag.setPagina(pag.pagina + 1)}>
        Siguiente
      </button>
    </nav>
  );
}
