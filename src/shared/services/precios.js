// Precios del día (oro y dólar), con las mismas fuentes que usa la app móvil:
//  - Oro:   https://api.gold-api.com/price/XAU   (USD por onza troy)
//  - Dólar: https://open.er-api.com/v6/latest/USD  (respaldo: currency-api en jsDelivr)
//
// Cómo está pensado para que cargue rápido y no falle:
//  - Lo último consultado se guarda en localStorage: al abrir el Dashboard se muestra al instante (preciosGuardados)
//    y, si ya pasó una hora, se actualiza por detrás.
//  - Una sola consulta a la vez: si dos pantallas (o React StrictMode en desarrollo) piden los precios al mismo
//    tiempo, comparten la misma consulta. Antes se hacían dos y el servicio gratuito rechazaba la segunda.
//  - Cada fuente tiene su propio límite de tiempo (5 s) y un reintento rápido; si una falla se usa el último valor guardado de esa.
//  - precargarPrecios() se llama al iniciar sesión, para que ya estén listos cuando se abra el Dashboard.

export const GRAMOS_POR_ONZA_TROY = 31.1035;

const PRECIOS_CACHE_KEY = "gm_precios_dia_v1";
const PRECIOS_CACHE_MS = 60 * 60 * 1000; // 1 hora
const ACTUALIZAR_MIN_MS = 30 * 1000; // al pulsar "Actualizar", mínimo 30 s entre consultas
const DOLAR_VIGENTE_MS = 20 * 60 * 1000; // el dólar de la fuente gratuita cambia 1 vez al día: no se consulta más seguido
const LIMITE_FUENTE_MS = 5000; // cada fuente tiene 5 s para responder
const PAUSA_REINTENTO_MS = 700;

const URL_ORO = "https://api.gold-api.com/price/XAU";
const URL_DOLAR = "https://open.er-api.com/v6/latest/USD";
const URL_DOLAR_RESPALDO = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json";

const esNumeroValido = (n) => Number.isFinite(n) && n > 0;

const leerCache = () => {
  try {
    const raw = localStorage.getItem(PRECIOS_CACHE_KEY);
    const datos = raw ? JSON.parse(raw) : null;
    return datos && esNumeroValido(datos.oro) && esNumeroValido(datos.cop) ? datos : null;
  } catch {
    return null;
  }
};

/** Lo último guardado, al instante y sin internet (o null). Sirve para dibujar el Dashboard sin esperar. */
export const preciosGuardados = () => leerCache();

async function pedirJson(url) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), LIMITE_FUENTE_MS);
  try {
    const respuesta = await fetch(url, { signal: control.signal });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    return await respuesta.json();
  } finally {
    clearTimeout(reloj);
  }
}

/**
 * Intenta una vez más si la primera vez falla rápido (un corte breve de red o un rechazo momentáneo).
 * Si falló porque NO RESPONDIÓ a tiempo no se repite: así el peor caso es de 5 s y no de 10.
 */
async function conReintento(fn) {
  try {
    return await fn();
  } catch (e) {
    if (e && e.name === "AbortError") throw e;
    await new Promise((r) => setTimeout(r, PAUSA_REINTENTO_MS));
    return fn();
  }
}

const consultarOro = () =>
  conReintento(async () => {
    const oro = Number((await pedirJson(URL_ORO))?.price);
    if (!esNumeroValido(oro)) throw new Error("formato oro");
    return oro;
  });

const consultarDolar = () =>
  conReintento(async () => {
    try {
      const cop = Number((await pedirJson(URL_DOLAR))?.rates?.COP);
      if (!esNumeroValido(cop)) throw new Error("formato dolar");
      return cop;
    } catch {
      const cop = Number((await pedirJson(URL_DOLAR_RESPALDO))?.usd?.cop);
      if (!esNumeroValido(cop)) throw new Error("formato dolar respaldo");
      return cop;
    }
  });

/** Consulta las dos fuentes a la vez. Si solo una responde, la otra se completa con el último valor guardado. */
async function obtenerPreciosDelDia(cache, { forzar = false } = {}) {
  // El oro se consulta siempre; el dólar solo si lo guardado ya tiene más de 20 min (o si se pidió a la fuerza).
  const copDeCuando = cache ? (cache.copActualizado ?? cache.actualizado ?? 0) : 0;
  const dolarVigente = !forzar && cache && esNumeroValido(cache.cop) && Date.now() - copDeCuando < DOLAR_VIGENTE_MS;
  const [oroRes, dolarRes] = await Promise.allSettled([
    consultarOro(),
    dolarVigente ? Promise.resolve(cache.cop) : consultarDolar(),
  ]);
  const oroNuevo = oroRes.status === "fulfilled";
  const dolarNuevo = dolarRes.status === "fulfilled";
  // Si ninguna fuente respondió no hay nada nuevo: es un error (quien llamó decide si usa lo guardado).
  if (!oroNuevo && !dolarNuevo) throw new Error("precios no disponibles");

  const oro = oroNuevo ? oroRes.value : cache?.oro;
  const cop = dolarNuevo ? dolarRes.value : cache?.cop;
  if (!esNumeroValido(oro) || !esNumeroValido(cop)) throw new Error("precios no disponibles");

  // Si faltó una fuente, la hora no se actualiza: así se vuelve a intentar pronto.
  const completo = oroNuevo && dolarNuevo;
  const copActualizado = dolarNuevo && !dolarVigente ? Date.now() : copDeCuando;
  return { oro, cop, copActualizado, actualizado: completo ? Date.now() : (cache?.actualizado ?? 0), parcial: !completo };
}

let consultaEnCurso = null;

/**
 * Devuelve los precios del día (caché de 1 h). Si falla, usa el último guardado.
 * Con { forzar: true } (botón "Actualizar") consulta de nuevo sin esperar la hora de caché
 * y, si falla, lanza el error para avisar al usuario (conservando los precios ya mostrados).
 * Con { refrescar: true } (Dashboard) también consulta sin esperar la hora de caché, pero si falla
 * devuelve lo último guardado marcado como `parcial` (para que quien llama reintente) en vez de lanzar error.
 */
export function cargarPrecios({ forzar = false, refrescar = false } = {}) {
  const cache = leerCache();
  const pideNuevos = forzar || refrescar;
  if (cache) {
    const edad = Date.now() - cache.actualizado;
    if (!pideNuevos && edad < PRECIOS_CACHE_MS) return Promise.resolve(cache);
    // Evita saturar el servicio gratuito si se pulsa varias veces seguidas.
    if (pideNuevos && edad < ACTUALIZAR_MIN_MS) return Promise.resolve(cache);
  }

  // Una sola consulta a la vez: quien llegue mientras tanto espera esa misma.
  if (!consultaEnCurso) {
    consultaEnCurso = obtenerPreciosDelDia(cache, { forzar })
      .then((datos) => {
        try {
          localStorage.setItem(PRECIOS_CACHE_KEY, JSON.stringify(datos));
        } catch {
          /* sin almacenamiento disponible */
        }
        return datos;
      })
      .finally(() => {
        consultaEnCurso = null;
      });
  }

  return consultaEnCurso.catch((e) => {
    if (cache && !forzar) return refrescar ? { ...cache, parcial: true } : cache;
    throw e;
  });
}

/** Deja los precios listos en segundo plano (no molesta si falla). Se llama al iniciar sesión. */
export function precargarPrecios() {
  cargarPrecios().catch(() => {});
}

/** Precio del oro por gramo en la moneda indicada (COP o USD). "" si no hay precio. */
export function precioOroPorGramo(precios, moneda) {
  if (!precios) return "";
  const usdGramo = precios.oro / GRAMOS_POR_ONZA_TROY;
  return moneda === "USD"
    ? Number(usdGramo.toFixed(2))
    : Math.round(usdGramo * precios.cop);
}
