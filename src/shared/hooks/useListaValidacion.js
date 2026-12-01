import { useEffect, useState } from "react";
import { api, ultimaRespuesta } from "@/shared/services/api.js";

/**
 * Trae una lista de la API (ej. "/empleados") para comprobar repetidos MIENTRAS se escribe.
 * Si la lista ya se había cargado, se usa al instante y se actualiza por detrás.
 * Si el rol no puede ver ese módulo (403) o no hay conexión, queda vacía: el servidor igual valida al guardar.
 */
export function useListaValidacion(ruta) {
  const [lista, setLista] = useState(() => {
    const previa = ultimaRespuesta(ruta);
    return Array.isArray(previa) ? previa : [];
  });

  useEffect(() => {
    let activo = true;
    api
      .get(ruta)
      .then((datos) => {
        if (activo && Array.isArray(datos)) setLista(datos);
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, [ruta]);

  return lista;
}
