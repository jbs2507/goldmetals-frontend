// Reglas de validación de formularios.
// Portadas 1:1 desde la app móvil (lib/screens/module_form_screen.dart)
// para que web y móvil validen exactamente igual.

// Correo: texto@dominio.ext (sin espacios, sin puntos al inicio/final/seguidos en la parte local,
// dominio con puntos entre etiquetas y extensión de 2 o más letras).
export const RE_CORREO =
  /^[A-Za-z0-9_%+-]+(\.[A-Za-z0-9_%+-]+)*@([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

// Un nombre debe tener al menos una letra (no basta con puntos o guiones).
const RE_TIENE_LETRA = /[A-Za-zÀ-ÿñÑ]/;

// Tope de cualquier número del sistema (las columnas de la base aceptan hasta 18 dígitos).
export const MAX_NUMERO = 999999999999;

// Solo letras (con tildes y ñ), espacios y puntuación básica de nombres/razón social.
export const RE_SOLO_LETRAS = /^[A-Za-zÀ-ÿñÑ\s.,&'-]+$/;
const RE_SOLO_LETRAS_CHAR = /[A-Za-zÀ-ÿñÑ\s.,&'-]/;

// Solo dígitos (se permite el guion de documentos con dígito de verificación, ej. NIT).
export const RE_SOLO_DIGITOS = /^[0-9-]+$/;
const RE_SOLO_DIGITOS_CHAR = /[0-9-]/;

/** Quita en tiempo real cualquier carácter que no sea letra/espacio/puntuación de nombre. */
export function filtrarSoloLetras(valor) {
  return valor
    .split("")
    .filter((c) => RE_SOLO_LETRAS_CHAR.test(c))
    .join("")
    .replace(/\s{2,}/g, " ") // sin espacios dobles
    .replace(/^\s+/, ""); // sin espacios al inicio
}

/** Quita en tiempo real cualquier carácter que no sea dígito (o guion). */
export function filtrarSoloDigitos(valor) {
  return valor
    .split("")
    .filter((c) => RE_SOLO_DIGITOS_CHAR.test(c))
    .join("");
}

const dos = (n) => String(n).padStart(2, "0");

/** Fecha de hoy según la hora del computador (AAAA-MM-DD). toISOString() usa UTC y en Colombia
 *  cambia de día a las 7 p. m., por eso no se usa. */
export function hoyISO() {
  const h = new Date();
  return `${h.getFullYear()}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}`;
}

/** Momento actual para un campo datetime-local (AAAA-MM-DDTHH:MM). */
export function ahoraLocal() {
  const h = new Date();
  return `${hoyISO()}T${dos(h.getHours())}:${dos(h.getMinutes())}`;
}

/** Tope (atributo max) de un campo date: hoy. Al editar, si la fecha guardada ya era posterior a hoy se respeta para no bloquear el registro. */
export function maxFecha(original) {
  const o = String(original ?? "").slice(0, 10);
  return o && o > hoyISO() ? o : hoyISO();
}

/** Tope (atributo max) de un campo datetime-local: este momento. Al editar respeta una fecha guardada posterior. */
export function maxFechaHora(original) {
  const o = String(original ?? "").slice(0, 16);
  return o && o > ahoraLocal() ? o : ahoraLocal();
}

/** Interpreta "AAAA-MM-DD" o "AAAA-MM-DDTHH:MM" como fecha LOCAL (new Date("AAAA-MM-DD") la toma como UTC). */
export function fechaLocal(texto) {
  const m = String(texto ?? "").match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0));
  return Number.isNaN(d.getTime()) ? null : d;
}

function hoySinHora() {
  const h = new Date();
  h.setHours(0, 0, 0, 0);
  return h;
}

/** Fecha de hoy sumando años (para topes como "no más de un año adelante"). */
export function hoyMasAnios(anios) {
  const h = new Date();
  return `${h.getFullYear() + anios}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}`;
}

/** Solo los dígitos de un teléfono (sin guiones ni espacios). */
const soloDigitosDe = (txt) => String(txt ?? "").replace(/\D/g, "");

/**
 * Valida un campo según sus reglas y devuelve el mensaje de error
 * (igual que en móvil) o "" si es válido.
 *
 * opciones:
 *  - requerido: campo obligatorio
 *  - tipo: 'text' | 'number' | 'email' | 'date'
 *  - soloLetras / soloDigitos: restricciones de contenido
 *  - telefono: entre 7 y 15 dígitos
 *  - longitudMin / longitudMax: mínimo y máximo de caracteres
 *  - tipo 'number': nunca negativo (salvo permitirNegativo); min / max: rango; decimales: máximo de decimales
 *  - tipo 'date': admite hoy y fechas anteriores; no acepta fechas posteriores a hoy;
 *      valorOriginal: si la fecha sigue igual que al abrir el registro (edición) no se revalida.
 */
export function validarCampo(valor, opciones = {}) {
  const {
    requerido = false,
    tipo = "text",
    soloLetras = false,
    soloDigitos = false,
    telefono = false,
    longitudMin = 0,
    longitudMax = 0,
    min,
    max,
    decimales,
    permitirNegativo = false,
    valorOriginal,
  } = opciones;
  const txt = `${valor ?? ""}`.trim();

  if (requerido && !txt) return "Campo obligatorio";

  if (tipo === "number" && txt) {
    const n = Number(txt);
    if (!Number.isFinite(n)) return "Número no válido";
    if (requerido && n <= 0) return "Debe ser mayor a 0";
    if (n < 0 && !permitirNegativo) return "No puede ser negativo";
    if (min !== undefined && n < min) return `El valor mínimo es ${min}`;
    if (max !== undefined && n > max) return `El valor máximo es ${max}`;
    if (n > MAX_NUMERO) return "El valor es demasiado grande";
    if (decimales !== undefined) {
      const parteDecimal = txt.split(/[.,]/)[1];
      if (parteDecimal && parteDecimal.length > decimales) {
        return decimales === 0 ? "Solo se permiten números enteros" : `Máximo ${decimales} decimales`;
      }
    }
  }

  if (tipo === "email" && txt && !RE_CORREO.test(txt)) return "Correo no válido";

  if (soloLetras && txt && (!RE_SOLO_LETRAS.test(txt) || !RE_TIENE_LETRA.test(txt))) return "Solo se permiten letras";

  if (soloDigitos && txt && !RE_SOLO_DIGITOS.test(txt)) return "Solo se permiten números";

  if (longitudMin && txt && txt.length < longitudMin) return `Mínimo ${longitudMin} caracteres`;

  if (longitudMax && txt.length > longitudMax) return `Máximo ${longitudMax} caracteres`;

  if (telefono && txt) {
    const n = soloDigitosDe(txt).length;
    const digitos = soloDigitosDe(txt);
    if (n < 7 || n > 15) return "El teléfono debe tener entre 7 y 15 dígitos";
    if (/^(\d)\1+$/.test(digitos)) return "El teléfono no es válido";
  }

  if (tipo === "date" && txt && txt !== `${valorOriginal ?? ""}`) {
    const d = fechaLocal(txt);
    if (!d) return "Fecha no válida";
    if (d.getFullYear() < 1900) return "Fecha no válida";
    const dia = new Date(d);
    dia.setHours(0, 0, 0, 0);
    if (dia > hoySinHora()) return "La fecha no puede ser posterior a hoy";
  }

  return "";
}

/**
 * Valida un objeto de formulario completo contra un mapa de reglas:
 *   { campo: { requerido, tipo, soloLetras, soloDigitos } }
 * Devuelve el objeto de errores (vacío si todo es válido).
 */
export function validarFormulario(valores, reglas) {
  const errores = {};
  for (const campo of Object.keys(reglas)) {
    const msg = validarCampo(valores[campo], reglas[campo]);
    if (msg) errores[campo] = msg;
  }
  return errores;
}

// ---------------------------------------------------------------------------
// Documentos de identificación
// ---------------------------------------------------------------------------

// Formato de cada tipo de documento (solo los que tienen un formato fijo).
const FORMATO_DOCUMENTO = {
  NIT: { re: /^\d{9,10}(-\d)?$/, msg: "El NIT debe tener 9 o 10 dígitos (con o sin guion y dígito de verificación)" },
  CC: { re: /^\d{6,10}$/, msg: "La cédula debe tener entre 6 y 10 dígitos" },
  CE: { re: /^\d{6,10}$/, msg: "La cédula de extranjería debe tener entre 6 y 10 dígitos" },
  TI: { re: /^\d{10,11}$/, msg: "La tarjeta de identidad debe tener 10 u 11 dígitos" },
  PASAPORTE: { re: /^[A-Za-z0-9-]{5,20}$/, msg: "El pasaporte debe tener entre 5 y 20 caracteres" },
  PEP: { re: /^[A-Za-z0-9-]{5,20}$/, msg: "El número debe tener entre 5 y 20 caracteres" },
  PPT: { re: /^[A-Za-z0-9-]{5,20}$/, msg: "El número debe tener entre 5 y 20 caracteres" },
  EXTRANJERO: { re: /^[A-Za-z0-9-]{4,25}$/, msg: "El documento debe tener entre 4 y 25 caracteres" },
};

/** Valida el formato del número según el tipo de documento. Devuelve el mensaje o "". */
export function validarNumeroDocumento(tipoDocumento, numero) {
  const txt = `${numero ?? ""}`.trim();
  if (!txt) return "";
  const formato = FORMATO_DOCUMENTO[tipoDocumento];
  if (formato && !formato.re.test(txt)) return formato.msg;
  if (/^0+$/.test(txt.replace(/-/g, ""))) return "Número de documento no válido";
  return "";
}

/** Placa colombiana: 3 letras + 3 números (carros) o 3 letras + 2 números + 1 letra (motos). */
export const RE_PLACA = /^[A-Z]{3}\d{2}[A-Z0-9]$/;
export const validarPlaca = (placa) =>
  `${placa ?? ""}`.trim() && !RE_PLACA.test(`${placa}`.trim().toUpperCase())
    ? "Placa no válida (ej. ABC123)"
    : "";

// ---------------------------------------------------------------------------
// Archivos adjuntos
// ---------------------------------------------------------------------------

export const MAX_ARCHIVO_MB = 5;
export const EXT_PDF = [".pdf"];
export const EXT_PDF_IMAGEN = [".pdf", ".jpg", ".jpeg", ".png"];

/** Valida un archivo elegido: formato permitido, que no esté vacío y que no pese más de 5 MB. */
export function validarArchivo(archivo, { extensiones = EXT_PDF, maxMB = MAX_ARCHIVO_MB } = {}) {
  // Un nombre de archivo (documento ya guardado) o nada: no hay nada que revisar.
  if (!archivo || typeof archivo === "string") return "";
  const nombre = String(archivo.name ?? "").toLowerCase();
  const ext = nombre.includes(".") ? nombre.slice(nombre.lastIndexOf(".")) : "";
  if (!extensiones.includes(ext)) {
    return `Formato no permitido. Usa ${extensiones.map((x) => x.slice(1).toUpperCase()).join(" o ")}`;
  }
  if (archivo.size === 0) return "El archivo está vacío";
  if (archivo.size > maxMB * 1024 * 1024) return `El archivo no puede pesar más de ${maxMB} MB`;
  return "";
}

/**
 * Para el onChange de un <input type="file">: devuelve { archivo, error }.
 * Si el archivo no es válido, se limpia el campo para que no quede seleccionado.
 */
export function archivoElegido(e, opciones) {
  const archivo = e.target.files?.[0] || null;
  const error = validarArchivo(archivo, opciones);
  if (error) e.target.value = "";
  return { archivo: error ? null : archivo, error };
}

// ---------------------------------------------------------------------------
// Contraseña nueva
// ---------------------------------------------------------------------------

/** 8 a 72 caracteres, con al menos una letra y un número, sin espacios al inicio o al final. */
export function validarContrasenaNueva(clave) {
  const t = String(clave ?? "");
  if (!t) return "Campo obligatorio";
  if (t.length < 8) return "La contraseña debe tener mínimo 8 caracteres";
  if (t.length > 72) return "La contraseña no puede superar 72 caracteres";
  if (t !== t.trim()) return "La contraseña no puede empezar ni terminar con espacios";
  if (!/[A-Za-z]/.test(t) || !/\d/.test(t)) return "Debe incluir al menos una letra y un número";
  return "";
}
