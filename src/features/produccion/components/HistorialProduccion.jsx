import HistorialEstados from "@/shared/components/HistorialEstados.jsx";
import { codigoProduccion, etiquetaEstadoProduccion } from "@/features/produccion/services/produccion.js";

/** Historial de estados y fechas de una producción. */
export default function HistorialProduccion({ produccion, className, icono }) {
  return (
    <HistorialEstados
      titulo={`Historial de la producción #${codigoProduccion(produccion.id_orden_produccion)}`}
      historial={produccion.historial || []}
      etiqueta={etiquetaEstadoProduccion}
      className={className}
      icono={icono}
    />
  );
}
