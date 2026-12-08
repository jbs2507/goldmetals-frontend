import { useCallback, useEffect, useState } from "react";
import Modal from "@/shared/components/Modal.jsx";
import HistorialEstados from "@/shared/components/HistorialEstados.jsx";
import { usePermisos } from "@/shared/hooks/usePermisos.js";
import { archivoElegido, hoyISO } from "@/shared/utils/validaciones.js";
import { descargarArchivo } from "@/shared/utils/documentos.js";
import { formatearFecha } from "@/shared/utils/fechas.js";
import {
  bajarContrato, generarContrato, listarContratos, marcarContratoEnNotaria, subirContratoFirmado,
} from "@/features/clientes/services/clientes.js";

const PASOS = [
  { estado: "GENERADO", texto: "Generado" },
  { estado: "EN_NOTARIA", texto: "En notaría" },
  { estado: "FIRMADO", texto: "Firmado" },
];
const ETIQUETA = { GENERADO: "Generado", EN_NOTARIA: "En notaría", FIRMADO: "Firmado", REEMPLAZADO: "Reemplazado", SIN_CONTRATO: "Sin contrato" };
const ETIQUETA_FALTA = { ciudad: "la ciudad de domicilio", direccion: "la dirección", representante_documento: "la cédula del representante legal" };
// Fecha de HOY en la hora local (no en UTC: de 7 p. m. en adelante en Colombia, UTC ya marca mañana y el servidor la rechazaría).
const hoy = () => hoyISO();

function PasosContrato({ estado }) {
  const indice = PASOS.findIndex((p) => p.estado === estado);
  return (
    <ol className="contrato-pasos">
      {PASOS.map((p, i) => (
        <li key={p.estado} className={i < indice ? "hecho" : i === indice ? "actual" : ""}>
          <span>{i < indice || (i === indice && estado === "FIRMADO") ? "✔" : i + 1}</span>
          {p.texto}
        </li>
      ))}
    </ol>
  );
}

/** Ventana para generar el contrato: pide lo que la ficha no tiene (y deja corregir lo que sí) y la fecha. */
function GenerarContratoModal({ cliente, info, onCerrar, onGenerado }) {
  const esJuridica = cliente.tipo_cliente === "JURIDICA";
  const [datos, setDatos] = useState({
    fecha_contrato: hoy(),
    alias: info.alias_sugerido || "EL CLIENTE",
    ciudad: cliente.ciudad || "",
    direccion: cliente.direccion || "",
    representante_documento: cliente.representante_documento || "",
    guardar_en_ficha: true,
  });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const cambiar = (e) => {
    const { name, value, type, checked } = e.target;
    setDatos((d) => ({ ...d, [name]: type === "checkbox" ? checked : name === "representante_documento" ? value.replace(/[^0-9.]/g, "") : value }));
  };
  const falta = (campo) => info.faltan.includes(campo);

  const enviar = async (e) => {
    e.preventDefault();
    if (enviando) return;
    const nuevos = {};
    if (!datos.ciudad.trim()) nuevos.ciudad = "Escribe la ciudad de domicilio";
    if (!datos.direccion.trim()) nuevos.direccion = "Escribe la dirección";
    if (esJuridica && !datos.representante_documento.trim()) nuevos.representante_documento = "Escribe la cédula del representante legal";
    if (!datos.fecha_contrato) nuevos.fecha_contrato = "Elige la fecha del contrato";
    if (!datos.alias.trim()) nuevos.alias = "Escribe cómo se llamará en el contrato";
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;
    setEnviando(true);
    const r = await generarContrato(cliente.id_cliente, datos);
    setEnviando(false);
    if (!r.ok) return setErrores({ [r.campo || "general"]: r.error });
    onGenerado(r.datos);
  };

  const campo = (nombre, etiqueta, props = {}) => (
    <div className="form-campo">
      <label>{etiqueta}{falta(nombre) ? " *" : ""}</label>
      <input name={nombre} value={datos[nombre]} onChange={cambiar} {...props} />
      {errores[nombre] && <span className="err">{errores[nombre]}</span>}
    </div>
  );

  return (
    <Modal titulo="Generar contrato" subtitulo={cliente.nombre} ancho={680} onCerrar={onCerrar}>
      <form className="cliente-form contrato-modal" onSubmit={enviar}>
        <p className="contrato-nota">
          El resto de datos (nombre, documento, representante, teléfono y correo) salen de la ficha del cliente.
          {info.faltan.length > 0 && ` Falta ${info.faltan.map((f) => ETIQUETA_FALTA[f]).join(", ")}.`}
        </p>
        <div className="form-grid">
          {campo("fecha_contrato", "Fecha del contrato", { type: "date" })}
          {campo("alias", "Cómo se llamará el cliente en el contrato", { placeholder: "EL CLIENTE" })}
          {campo("ciudad", "Ciudad de domicilio", { placeholder: "Ej. Medellín (Antioquia)" })}
          {campo("direccion", "Dirección para notificaciones", { placeholder: "Ej. Carrera 49 # 50-22 Of. 312A" })}
          {esJuridica && campo("representante_documento", "Cédula del representante legal", { placeholder: "Ej. 8071610", inputMode: "numeric" })}
        </div>
        <label className="contrato-check">
          <input type="checkbox" name="guardar_en_ficha" checked={datos.guardar_en_ficha} onChange={cambiar} />
          Guardar estos datos en la ficha del cliente
        </label>
        {errores.general && <span className="err">{errores.general}</span>}
        <div className="form-acciones-cliente">
          <button type="button" className="btn-cancelar-cliente" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn-guardar-cliente" disabled={enviando}>{enviando ? "Generando..." : "Generar contrato"}</button>
        </div>
      </form>
    </Modal>
  );
}

/** Sección "Contrato de colaboración" de la ficha del cliente: generar, descargar, enviar a notaría y subir el firmado. */
export default function ContratoCliente({ cliente, onCambio }) {
  const { puede } = usePermisos();
  const [info, setInfo] = useState(null); // null = cargando
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [abierto, setAbierto] = useState(false);

  const cargar = useCallback(async () => {
    const r = await listarContratos(cliente.id_cliente);
    if (r.ok) { setInfo(r.datos); setError(""); } else setError(r.error);
  }, [cliente.id_cliente]);
  useEffect(() => { cargar(); }, [cargar]);

  if (error) return <section className="form-seccion"><p className="err">{error}</p></section>;
  if (!info) return <section className="form-seccion"><p>Cargando contrato...</p></section>;

  const vigente = info.vigente;
  const estado = info.estado;
  const accion = async (fn) => {
    if (ocupado) return;
    setOcupado(true);
    const r = await fn();
    setOcupado(false);
    if (r && r.ok === false) alert(r.error);
    await cargar();
    onCambio?.();
  };
  const nombreArchivo = (ext) => `Contrato_colaboracion_${cliente.nombre.replace(/[^A-Za-z0-9]+/g, "_")}.${ext}`;
  const bajar = (formato) => accion(async () => {
    try { descargarArchivo(await bajarContrato(cliente.id_cliente, vigente.id_contrato, formato), nombreArchivo(formato)); } catch (e) { return { ok: false, error: e.message }; }
    return null;
  });
  const subirFirmado = (e) => {
    const { archivo, error: err } = archivoElegido(e);
    e.target.value = "";
    if (err) return alert(err);
    if (archivo) accion(() => subirContratoFirmado(cliente.id_cliente, vigente.id_contrato, archivo));
  };

  return (
    <section className="form-seccion contrato-seccion">
      <div className="form-seccion-titulo">
        <h2>Contrato de colaboración</h2>
        <p>El sistema arma el contrato con los datos del cliente. Se descarga, se firma en la notaría y se sube escaneado.</p>
      </div>

      <div className="contrato-estado">
        <span className={`contrato-badge contrato-${estado.toLowerCase()}`}>{ETIQUETA[estado]}</span>
        {vigente && <small>Fecha del contrato: {formatearFecha(vigente.fecha_contrato)} · Generado por {vigente.usuario_genera || "—"}</small>}
        {vigente && <HistorialEstados titulo="Historial del contrato" historial={vigente.historial} className="btn-contrato-accion" etiqueta={(e) => ETIQUETA[e] || e} />}
      </div>

      {vigente && <PasosContrato estado={estado} />}

      <div className="contrato-acciones">
        {estado !== "FIRMADO" && puede("editar") && (
          <button type="button" className="btn-contrato-accion" onClick={() => setAbierto(true)} disabled={ocupado}>
            {vigente ? "Generar de nuevo" : "Generar contrato"}
          </button>
        )}
        {vigente && puede("descargar") && (
          <>
            <button type="button" className="btn-contrato-accion" onClick={() => bajar("docx")} disabled={ocupado}>⬇ Word (editable)</button>
            <button type="button" className="btn-contrato-accion" onClick={() => bajar("pdf")} disabled={ocupado}>⬇ PDF</button>
          </>
        )}
        {estado === "GENERADO" && puede("editar") && (
          <button type="button" className="btn-contrato-accion" disabled={ocupado} onClick={() => accion(() => marcarContratoEnNotaria(cliente.id_cliente, vigente.id_contrato))}>
            Marcar como enviado a notaría
          </button>
        )}
        {(estado === "GENERADO" || estado === "EN_NOTARIA") && puede("editar") && (
          <label className="btn-contrato-accion">
            ⬆ Subir contrato firmado
            <input type="file" accept=".pdf" onChange={subirFirmado} />
          </label>
        )}
      </div>

      {estado === "FIRMADO" && <p className="contrato-nota">El contrato firmado quedó guardado en «Documentos legales» como Contrato.</p>}
      {estado === "SIN_CONTRATO" && info.faltan.length > 0 && puede("editar") && (
        <p className="contrato-nota">Para generarlo se te pedirá {info.faltan.map((f) => ETIQUETA_FALTA[f]).join(", ")}.</p>
      )}

      {abierto && (
        <GenerarContratoModal
          cliente={cliente}
          info={info}
          onCerrar={() => setAbierto(false)}
          onGenerado={() => { setAbierto(false); cargar(); onCambio?.(); }}
        />
      )}
    </section>
  );
}
