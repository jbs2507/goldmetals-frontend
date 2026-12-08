// Control de documentos repetidos: nadie se puede registrar dos veces con el mismo número.
// Se compara sin puntos, espacios ni mayúsculas, y en NIT sin el dígito de verificación
// (900123456 y 900.123.456-1 son el mismo NIT).

/** Forma "limpia" de un número de documento para poder compararlo. */
export function normalizarDocumento(valor, tipoDocumento) {
  let txt = String(valor ?? "").trim().toUpperCase().replace(/[\s.]/g, "");
  if (tipoDocumento === "NIT") txt = txt.split("-")[0];
  return txt;
}

// ---------------------------------------------------------------------------
// Repetidos en tiempo real (sobre listas que ya se leyeron de la API)
// ---------------------------------------------------------------------------

const sinTildes = (v) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Compara textos sin importar mayúsculas, tildes ni espacios de más. */
export const mismoTexto = (a, b) => sinTildes(a) === sinTildes(b);

/**
 * Busca, en una lista de la API, otro registro con el mismo tipo y número de documento.
 * campoId + idActual: para no compararse consigo mismo al editar.
 */
export function documentoRepetidoEnLista(lista, { tipoDocumento, numero, campoId, idActual, campoDocumento = "numero_documento" }) {
  const buscado = normalizarDocumento(numero, tipoDocumento);
  if (!buscado) return null;
  const sinId = idActual === undefined || idActual === null || idActual === "";
  return (
    (lista || []).find(
      (r) =>
        (sinId || String(r[campoId]) !== String(idActual)) &&
        String(r.tipo_documento ?? "") === String(tipoDocumento ?? "") &&
        normalizarDocumento(r[campoDocumento], r.tipo_documento) === buscado
    ) || null
  );
}

/** Otro registro con el mismo valor en un campo de texto (correo, nombre...). */
export function textoRepetidoEnLista(lista, { campo, valor, campoId, idActual }) {
  if (!sinTildes(valor)) return null;
  const sinId = idActual === undefined || idActual === null || idActual === "";
  return (
    (lista || []).find((r) => (sinId || String(r[campoId]) !== String(idActual)) && mismoTexto(r[campo], valor)) || null
  );
}

/**
 * Misma regla que el servidor para personas (usuarios y empleados):
 *  - el mismo correo no puede estar a nombre de otra persona,
 *  - el mismo nombre no puede aparecer con otro correo.
 * candidato: { nombre, correo }. otros: [{ nombre, correo, origen: "usuario" | "empleado" }].
 * Devuelve { campo, mensaje } o null.
 */
export function conflictoIdentidad(candidato, otros) {
  const nombre = sinTildes(candidato.nombre);
  const correo = sinTildes(candidato.correo);
  if (!correo) return null;
  const quien = (o) => (o.origen === "usuario" ? "un usuario" : "un empleado");

  for (const o of otros) {
    if (sinTildes(o.correo) !== correo) continue;
    return sinTildes(o.nombre) === nombre
      ? { campo: "correo", mensaje: `Esta persona ya está registrada como ${quien(o)} con ese correo` }
      : { campo: "correo", mensaje: `Este correo ya pertenece a ${quien(o)} llamado «${o.nombre}»` };
  }
  for (const o of otros) {
    const otroCorreo = sinTildes(o.correo);
    if (otroCorreo && sinTildes(o.nombre) === nombre) {
      return {
        campo: "nombre_completo",
        mensaje: `«${o.nombre}» ya está registrado como ${quien(o)} con otro correo (${o.correo}). Usa ese correo o un nombre diferente`,
      };
    }
  }
  return null;
}
