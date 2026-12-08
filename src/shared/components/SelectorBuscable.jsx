import { useEffect, useId, useMemo, useRef, useState } from "react";

/**
 * Selector con buscador: la persona escribe el número de documento (NIT, CC, pasaporte...) o el nombre y la lista se
 * filtra al instante con los registros que coinciden. Si lo escrito es un documento exacto, queda elegido su dueño.
 *
 *  opciones   [{ valor, titulo, documento, tipoDocumento, deshabilitada }]  (tipoDocumento: texto corto como "NIT" o "CC";
 *             deshabilitada: se ve en la lista pero no se puede elegir)
 *  value      valor elegido ("" si no hay)
 *  onChange   (valor) => void
 */
const sinTildes = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// Documento comparable: sin puntos, guiones ni espacios (900.123.456-1 = 9001234561).
const docLimpio = (t) => String(t ?? "").toUpperCase().replace(/[\s.-]/g, "");

const etiquetaDe = (o) =>
  o ? (o.documento ? `${o.titulo} · ${o.tipoDocumento ? `${o.tipoDocumento} ` : ""}${o.documento}` : o.titulo) : "";

const MAX_VISIBLES = 50;

export default function SelectorBuscable({
  id,
  name,
  opciones = [],
  value = "",
  onChange,
  placeholder = "Escribe el documento o el nombre",
  disabled = false,
  required = false,
  textoVacio = "No hay registros que coincidan",
}) {
  const idLista = useId();
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [enfocado, setEnfocado] = useState(false);
  const [activo, setActivo] = useState(0);
  const refCaja = useRef(null);

  const elegida = useMemo(() => opciones.find((o) => String(o.valor) === String(value)) || null, [opciones, value]);

  // Si el valor cambia desde afuera (al editar, o al elegir un pedido), el texto lo sigue mientras no se esté escribiendo.
  useEffect(() => {
    if (!enfocado) setTexto(etiquetaDe(elegida));
  }, [elegida, enfocado]);

  const filtradas = useMemo(() => {
    const q = sinTildes(texto);
    const qDoc = docLimpio(texto);
    if (!q) return opciones.slice(0, MAX_VISIBLES);
    // Si ya hay una opción elegida y el texto es su etiqueta, se muestra toda la lista para poder cambiar.
    if (elegida && texto === etiquetaDe(elegida)) return opciones.slice(0, MAX_VISIBLES);
    const puntuar = (o) => {
      const d = docLimpio(o.documento);
      if (qDoc && d && d === qDoc) return 0; // documento exacto
      if (qDoc && d && d.startsWith(qDoc)) return 1; // empieza por lo escrito
      if (qDoc && d && d.includes(qDoc)) return 2;
      if (sinTildes(o.titulo).startsWith(q)) return 3;
      if (sinTildes(o.titulo).includes(q)) return 4;
      return -1;
    };
    return opciones
      .map((o) => ({ o, p: puntuar(o) }))
      .filter((x) => x.p >= 0)
      .sort((a, b) => a.p - b.p)
      .slice(0, MAX_VISIBLES)
      .map((x) => x.o);
  }, [opciones, texto, elegida]);

  useEffect(() => setActivo(0), [texto]);

  // El dueño de un documento exacto: si lo escrito coincide con el documento de un solo registro, ese queda elegido.
  const duenoExacto = (t) => {
    const qDoc = docLimpio(t);
    if (qDoc.length < 3) return null;
    const exactos = opciones.filter((o) => {
      const d = docLimpio(o.documento);
      if (!d || o.deshabilitada) return false;
      // En un NIT el dígito de verificación es opcional (900123456 = 900123456-1).
      return d === qDoc || (o.tipoDocumento === "NIT" && d.slice(0, -1) === qDoc);
    });
    return exactos.length === 1 ? exactos[0] : null;
  };

  const elegir = (o) => {
    if (o.deshabilitada) return;
    onChange?.(String(o.valor));
    setTexto(etiquetaDe(o));
    setAbierto(false);
  };

  const alEscribir = (e) => {
    const t = e.target.value;
    setTexto(t);
    setAbierto(true);
    if (!t.trim()) {
      if (value !== "") onChange?.("");
      return;
    }
    const dueno = duenoExacto(t);
    if (dueno) {
      if (String(dueno.valor) !== String(value)) onChange?.(String(dueno.valor));
    } else if (value !== "") {
      onChange?.(""); // lo escrito ya no corresponde al registro elegido
    }
  };

  const alTeclear = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAbierto(true);
      setActivo((a) => Math.min(a + 1, Math.max(filtradas.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActivo((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && abierto && filtradas[activo]) {
      e.preventDefault(); // no enviar el formulario: solo elegir
      elegir(filtradas[activo]);
    } else if (e.key === "Escape") {
      setAbierto(false);
    }
  };

  const alSalir = () => {
    setEnfocado(false);
    setAbierto(false);
    setTexto(etiquetaDe(elegida)); // lo que no quedó elegido se descarta
  };

  const dueno = enfocado && elegida && texto !== etiquetaDe(elegida) ? elegida : null;

  return (
    <div className="selector-buscable" ref={refCaja}>
      <input
        id={id}
        name={name}
        type="text"
        role="combobox"
        aria-expanded={abierto}
        aria-controls={idLista}
        aria-autocomplete="list"
        autoComplete="off"
        value={texto}
        placeholder={placeholder}
        disabled={disabled}
        required={required && !value}
        onChange={alEscribir}
        onKeyDown={alTeclear}
        onFocus={() => {
          setEnfocado(true);
          setAbierto(true);
        }}
        onBlur={alSalir}
      />
      {abierto && !disabled && (
        <ul className="selector-buscable-lista" id={idLista} role="listbox">
          {filtradas.length === 0 ? (
            <li className="selector-buscable-vacio">{textoVacio}</li>
          ) : (
            filtradas.map((o, i) => (
              <li
                key={o.valor}
                role="option"
                aria-selected={String(o.valor) === String(value)}
                aria-disabled={o.deshabilitada || undefined}
                className={`selector-buscable-opcion${i === activo ? " activa" : ""}${String(o.valor) === String(value) ? " elegida" : ""}${o.deshabilitada ? " deshabilitada" : ""}`}
                // mouseDown (y no click) para que el input no pierda el foco antes de elegir
                onMouseDown={(e) => {
                  e.preventDefault();
                  elegir(o);
                }}
                onMouseEnter={() => setActivo(i)}
              >
                <span className="selector-buscable-titulo">{o.titulo}</span>
                {o.documento && (
                  <span className="selector-buscable-doc">
                    {o.tipoDocumento ? `${o.tipoDocumento} ` : ""}
                    {o.documento}
                  </span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
      {dueno && (
        <span className="selector-buscable-dueno">
          ✓ {dueno.titulo}
          {dueno.documento ? ` · ${dueno.tipoDocumento ? `${dueno.tipoDocumento} ` : ""}${dueno.documento}` : ""}
        </span>
      )}
    </div>
  );
}
