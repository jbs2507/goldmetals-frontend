import { useEffect, useState } from "react";
import { cargarPrecios } from "@/shared/services/precios.js";

/** Hook: precios del día { oro, cop, actualizado } o null mientras carga / si no hay. */
export function usePreciosDia() {
  const [precios, setPrecios] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;
    cargarPrecios()
      .then((p) => activo && setPrecios(p))
      .catch(() => activo && setError(true));
    return () => {
      activo = false;
    };
  }, []);

  return { precios, error };
}
