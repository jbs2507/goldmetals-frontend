/** "2026-09-23" -> "23/09/2026" */
export function formatearFecha(iso) {
  if (!iso) return "No registrada";
  const [a, m, d] = String(iso).slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : iso;
}
