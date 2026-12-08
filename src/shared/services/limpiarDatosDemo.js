// Borra UNA sola vez los datos de ejemplo que versiones anteriores guardaron en el navegador (localStorage).
// Todos los módulos ya guardan en la base de datos a través de la API; esto solo quita lo que quedó de las versiones
// que guardaban en el navegador.
const PREFIJO = 'gm-datos-'

const MARCA = 'gm-datos-demo-limpiados'

export function limpiarDatosDemo() {
  try {
    if (localStorage.getItem(MARCA)) return
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIJO))
      .forEach((k) => localStorage.removeItem(k))
    localStorage.setItem(MARCA, '1')
  } catch {
    /* sin almacenamiento: no hay nada que limpiar */
  }
}
