import { useEffect, useState } from "react";

/** Pagina un arreglo ya filtrado. */
export function usePaginacion(items, porPagina = 5) {
  const [pagina, setPagina] = useState(1);
  const total = Math.max(1, Math.ceil(items.length / porPagina));
  const actual = Math.min(pagina, total);
  // Al cambiar la búsqueda o los filtros (cambia la cantidad de resultados), vuelve a la página 1.
  useEffect(() => {
    setPagina(1);
  }, [items.length]);
  useEffect(() => {
    if (pagina > total) setPagina(total);
  }, [pagina, total]);
  const inicio = (actual - 1) * porPagina;
  return {
    items: items.slice(inicio, inicio + porPagina),
    todos: items,
    pagina: actual,
    total,
    cantidad: items.length,
    desde: items.length ? inicio + 1 : 0,
    hasta: Math.min(inicio + porPagina, items.length),
    setPagina,
  };
}
