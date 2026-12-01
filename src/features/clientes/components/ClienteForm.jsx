import { useEffect, useState } from "react";
import { archivoElegido, filtrarSoloDigitos, filtrarSoloLetras, validarFormulario, validarNumeroDocumento } from "@/shared/utils/validaciones.js";
import DocumentoAdjunto from "@/shared/components/DocumentoAdjunto.jsx";
import { documentoDe } from "@/shared/services/documentos.js";
import { cargarPaises } from "@/shared/services/paises.js";
import { TIPOS_DOCUMENTO, tiposDocumentoPorPersona, tipoDocumentoPorDefecto, tipoDocumentoSoloDigitos } from "@/shared/utils/tiposDocumento.js";
import { documentoRepetidoEnLista } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { useListaValidacion } from "@/shared/hooks/useListaValidacion.js";

const reglasCliente = (tipoDocumento, esJuridica) => ({
  tipo_cliente: { requerido: true },
  nombre: { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 200 },
  tipo_documento: { requerido: true },
  numero_documento: {
    requerido: true,
    soloDigitos: tipoDocumentoSoloDigitos(tipoDocumento),
  },
  // El país se elige de la lista (algunos llevan guion o apóstrofo), no se escribe.
  pais: { requerido: true },
  telefono: { requerido: true, soloDigitos: true, telefono: true },
  correo: { requerido: true, tipo: "email", longitudMax: 150 },
  ...(esJuridica
    ? {
        representante_nombre: { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 150 },
        representante_correo: { requerido: true, tipo: "email", longitudMax: 150 },
      }
    : {}),
});

// Letras, números y guion (pasaportes y documentos extranjeros).
const filtrarAlfanumerico = (valor) => valor.replace(/[^A-Za-z0-9-]/g, "");

export default function ClienteForm({ cliente, onGuardar, onCancelar, soloEstado = false }) {
  // En edición solo se puede cambiar el estado; el resto de datos queda bloqueado.
  const bloqueado = soloEstado;

  const [formulario, setFormulario] = useState({
    tipo_cliente: "",
    nombre: "",
    tipo_documento: "",
    numero_documento: "",
    representante_nombre: "",
    representante_correo: "",
    representante_documento: "",
    ciudad: "",
    direccion: "",
    pais: "",
    telefono: "",
    correo: "",
    estado: "ACTIVO",
    camaraComercio: null,
    contrato: null,
  });

  const [erroresArchivo, setErroresArchivo] = useState({}); // errores de los PDF elegidos (formato, peso...)
  const [enviando, setEnviando] = useState(false);

  // Clientes ya registrados: para avisar EN VIVO si el documento ya existe.
  const clientes = useListaValidacion("/clientes");

  // Todas las reglas en un solo lugar: se revisan mientras se escribe y otra vez al guardar.
  const calcularErrores = (v) => {
    const e = validarFormulario(v, reglasCliente(v.tipo_documento, v.tipo_cliente === "JURIDICA"));

    // Formato del número y que no lo tenga ya otro cliente.
    if (!e.numero_documento) {
      const errFormato = validarNumeroDocumento(v.tipo_documento, v.numero_documento);
      if (errFormato) e.numero_documento = errFormato;
      else {
        const repetido = documentoRepetidoEnLista(clientes, {
          tipoDocumento: v.tipo_documento,
          numero: v.numero_documento,
          campoId: "id_cliente",
          idActual: cliente?.id_cliente,
        });
        if (repetido) e.numero_documento = `Este documento ya está registrado${repetido.nombre ? ` a nombre de ${repetido.nombre}` : ""}`;
      }
    }

    // En registro se pide la Cámara de Comercio; el contrato se genera después desde el listado de clientes y se sube firmado.
    if (!cliente && !v.camaraComercio) e.camaraComercio = "Adjunte la Cámara de Comercio";
    return e;
  };

  const { errores: erroresVivos, alCambiar, destocar, validar, errorServidor } = useErroresVivo(formulario, calcularErrores);
  const errores = { ...erroresVivos, ...erroresArchivo };
  // Lista de países que llega de la API (no se agregan a mano).
  const [paises, setPaises] = useState([]);
  const [cargandoPaises, setCargandoPaises] = useState(true);

  useEffect(() => {
    if (cliente) {
      setFormulario({
        tipo_cliente: cliente.tipo_cliente || "",
        nombre: cliente.nombre || "",
        tipo_documento: cliente.tipo_documento || tipoDocumentoPorDefecto(cliente.tipo_cliente),
        numero_documento: cliente.numero_documento || "",
        representante_nombre: cliente.representante_nombre || "",
        representante_correo: cliente.representante_correo || "",
        representante_documento: cliente.representante_documento || "",
        ciudad: cliente.ciudad || "",
        direccion: cliente.direccion || "",
        pais: cliente.pais || "",
        telefono: cliente.telefono || "",
        correo: cliente.correo || "",
        estado: cliente.estado || "ACTIVO",
        // Documentos ya guardados: llegan con el cliente ({ id_documento, nombre_archivo }).
        camaraComercio: documentoDe(cliente, "CAMARA_COMERCIO"),
        contrato: documentoDe(cliente, "CONTRATO"),
      });
    }
  }, [cliente]);

  useEffect(() => {
    let activo = true;
    cargarPaises().then((lista) => {
      if (!activo) return;
      setPaises(lista);
      setCargandoPaises(false);
    });
    return () => {
      activo = false;
    };
  }, []);

  // Si el cliente ya tenía un país guardado que no viene en la lista, se conserva.
  const opcionesPais =
    formulario.pais && !paises.includes(formulario.pais) ? [formulario.pais, ...paises] : paises;

  const opcionesDocumento = [...tiposDocumentoPorPersona(formulario.tipo_cliente)];
  if (formulario.tipo_documento && !opcionesDocumento.some((t) => t.valor === formulario.tipo_documento)) {
    const actual = TIPOS_DOCUMENTO.find((t) => t.valor === formulario.tipo_documento);
    if (actual) opcionesDocumento.push(actual);
  }
  const esNatural = formulario.tipo_cliente === "NATURAL";

  const handleChange = (e) => {
    const { name, value } = e.target;
    const limpio =
      name === "nombre" || name === "representante_nombre"
        ? filtrarSoloLetras(value)
        : name === "telefono" || name === "representante_documento"
        ? filtrarSoloDigitos(value)
        : name === "numero_documento"
        ? (tipoDocumentoSoloDigitos(formulario.tipo_documento) ? filtrarSoloDigitos(value) : filtrarAlfanumerico(value))
        : value;

    // Al elegir o cambiar el tipo de persona se propone su documento habitual
    // y se limpia el número, porque cada tipo de persona tiene sus propios documentos.
    if (name === "tipo_cliente") {
      destocar("numero_documento");
      setFormulario((actual) => ({
        ...actual,
        tipo_cliente: value,
        tipo_documento: tipoDocumentoPorDefecto(value),
        numero_documento: "",
        // El representante legal solo aplica a personas jurídicas.
        representante_nombre: value === "JURIDICA" ? actual.representante_nombre : "",
        representante_correo: value === "JURIDICA" ? actual.representante_correo : "",
        representante_documento: value === "JURIDICA" ? actual.representante_documento : "",
      }));
      return;
    }

    // Al cambiar el tipo de documento se limpia el número para que cumpla el nuevo formato.
    if (name === "tipo_documento") {
      destocar("numero_documento");
      setFormulario((actual) => ({ ...actual, tipo_documento: value, numero_documento: "" }));
      return;
    }

    setFormulario((actual) => ({ ...actual, [name]: limpio }));
  };

  const manejarArchivo = (e) => {
    const { name } = e.target;
    // Solo PDF, que no esté vacío y de máximo 5 MB.
    const { archivo, error } = archivoElegido(e);
    setErroresArchivo((prev) => ({ ...prev, [name]: error || undefined }));
    setFormulario((actual) => ({ ...actual, [name]: archivo }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;

    // Solo estado: no se revalidan los datos bloqueados.
    if (soloEstado) {
      setEnviando(true);
      const r = await onGuardar({ estado: formulario.estado });
      setEnviando(false);
      if (r && r.ok === false) errorServidor("general", r.error);
      return;
    }

    const nuevosErrores = validar();
    if (Object.keys(nuevosErrores).length > 0 || Object.values(erroresArchivo).some(Boolean)) return;

    // onGuardar guarda en la base de datos y devuelve { ok, error, campo, estado }: si falló, se muestra el mensaje
    // junto al campo que corresponde (un 409 es documento repetido) o, si no hay campo, sobre los botones.
    setEnviando(true);
    const r = await onGuardar({
      ...formulario,
      // Solo los documentos recién elegidos (los ya guardados no se vuelven a subir).
      archivos: [
        ["CAMARA_COMERCIO", formulario.camaraComercio],
        ["CONTRATO", formulario.contrato],
      ]
        .filter(([, archivo]) => archivo instanceof Blob)
        .map(([tipo, archivo]) => ({ tipo, archivo })),
    });
    setEnviando(false);
    if (r && r.ok === false) {
      const campo = r.campo && r.campo in formulario ? r.campo : r.estado === 409 ? "numero_documento" : "general";
      errorServidor(campo, r.error);
    }
  };

  return (
    <form className="cliente-form" onSubmit={handleSubmit} onChange={alCambiar} onBlur={alCambiar}>
      <section className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Información del cliente</h2>
          <p>
            {bloqueado
              ? "Datos registrados del cliente. Solo se puede cambiar el estado."
              : "Datos registrados del cliente."}
          </p>
        </div>

        <div className="form-grid">
          <div className="form-campo">
            <label>Tipo de cliente *</label>
            <select name="tipo_cliente" value={formulario.tipo_cliente} onChange={handleChange} disabled={bloqueado}>
              <option value="">Seleccionar tipo de persona</option>
              <option value="JURIDICA">Persona jurídica</option>
              <option value="NATURAL">Persona natural</option>
            </select>
            {errores.tipo_cliente && <span className="err">{errores.tipo_cliente}</span>}
          </div>

          {/* Primero solo el tipo de persona; al elegirlo aparecen el resto de datos */}
          {formulario.tipo_cliente && (
            <>

          <div className="form-campo">
            <label>Tipo de documento</label>
            <select name="tipo_documento" value={formulario.tipo_documento} onChange={handleChange} required disabled={bloqueado}>
              {opcionesDocumento.map((t) => (
                <option key={t.valor} value={t.valor}>{t.etiqueta}</option>
              ))}
            </select>
            {errores.tipo_documento && <span className="err">{errores.tipo_documento}</span>}
          </div>

          <div className="form-campo">
            <label>{formulario.tipo_documento === "NIT" ? "Número de NIT *" : "Número de documento *"}</label>
            <input
              type="text"
              name="numero_documento"
              value={formulario.numero_documento}
              onChange={handleChange}
              placeholder={formulario.tipo_documento === "NIT" ? "Ej. 900123456-1" : "Ingrese el número de documento"}
              disabled={bloqueado}
            />
            {errores.numero_documento && <span className="err">{errores.numero_documento}</span>}
          </div>

          <div className="form-campo">
            <label>{esNatural ? "Nombre *" : "Razón social *"}</label>
            <input
              type="text"
              name="nombre"
              value={formulario.nombre}
              onChange={handleChange}
              placeholder={esNatural ? "Ingrese el nombre" : "Ingrese la razón social"}
              disabled={bloqueado}
            />
            {errores.nombre && <span className="err">{errores.nombre}</span>}
          </div>

          <div className="form-campo">
            <label>Número de teléfono *</label>
            <input
              type="text"
              name="telefono"
              value={formulario.telefono}
              onChange={handleChange}
              placeholder="Ingrese el número de teléfono"
              disabled={bloqueado}
            />
            {errores.telefono && <span className="err">{errores.telefono}</span>}
          </div>

          {formulario.tipo_cliente === "JURIDICA" && (
            <>
              <div className="form-campo">
                <label>Nombre del representante legal *</label>
                <input
                  type="text"
                  name="representante_nombre"
                  value={formulario.representante_nombre}
                  onChange={handleChange}
                  placeholder="Ingrese el nombre del representante legal"
                  disabled={bloqueado}
                />
                {errores.representante_nombre && <span className="err">{errores.representante_nombre}</span>}
              </div>

              <div className="form-campo">
                <label>Correo del representante legal *</label>
                <input
                  type="email"
                  name="representante_correo"
                  value={formulario.representante_correo}
                  onChange={handleChange}
                  placeholder="Ingrese el correo del representante legal"
                  disabled={bloqueado}
                />
                {errores.representante_correo && <span className="err">{errores.representante_correo}</span>}
              </div>

              <div className="form-campo">
                <label>Cédula del representante legal</label>
                <input
                  type="text"
                  name="representante_documento"
                  value={formulario.representante_documento}
                  onChange={handleChange}
                  placeholder="Opcional: si falta, se pide al generar el contrato"
                  disabled={bloqueado}
                />
                {errores.representante_documento && <span className="err">{errores.representante_documento}</span>}
              </div>
            </>
          )}

          <div className="form-campo">
            <label>País</label>
            <select name="pais" value={formulario.pais} onChange={handleChange} required disabled={bloqueado || cargandoPaises}>
              <option value="">{cargandoPaises ? "Cargando países..." : "Seleccione el país"}</option>
              {opcionesPais.map((pais) => (
                <option key={pais} value={pais}>{pais}</option>
              ))}
            </select>
            {errores.pais && <span className="err">{errores.pais}</span>}
          </div>

          <div className="form-campo">
            <label>{formulario.tipo_cliente === "JURIDICA" ? "Correo electrónico de la empresa *" : "Correo electrónico *"}</label>
            <input
              type="email"
              name="correo"
              value={formulario.correo}
              onChange={handleChange}
              placeholder={formulario.tipo_cliente === "JURIDICA" ? "Ingrese el correo electrónico de la empresa" : "Ingrese el correo electrónico"}
              disabled={bloqueado}
            />
            {errores.correo && <span className="err">{errores.correo}</span>}
          </div>

          <div className="form-campo">
            <label>Ciudad de domicilio</label>
            <input
              type="text"
              name="ciudad"
              value={formulario.ciudad}
              onChange={handleChange}
              placeholder="Opcional. Ej. Medellín (Antioquia)"
              disabled={bloqueado}
            />
            {errores.ciudad && <span className="err">{errores.ciudad}</span>}
          </div>

          <div className="form-campo">
            <label>Dirección</label>
            <input
              type="text"
              name="direccion"
              value={formulario.direccion}
              onChange={handleChange}
              placeholder="Opcional: si falta, se pide al generar el contrato"
              disabled={bloqueado}
            />
            {errores.direccion && <span className="err">{errores.direccion}</span>}
          </div>

          {cliente && (
            <div className="form-campo">
              <label>Estado</label>
              <select name="estado" value={formulario.estado} onChange={handleChange}>
                <option value="ACTIVO">Activo</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
            </div>
          )}
            </>
          )}
        </div>
      </section>

      {/* DOCUMENTOS LEGALES: mismo selector que Compras, Proveedores y Ventas */}
      <section className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Documentos legales del cliente</h2>
          <p>
            {bloqueado
              ? "Documentos cargados del cliente. Puedes verlos o descargarlos."
              : "Adjunta los documentos legales correspondientes. Al pulsar el botón se abre la biblioteca de archivos."}
          </p>
        </div>

        <div className="documentos-unificados-grid">
          <DocumentoAdjunto
            titulo="Cámara de Comercio"
            name="camaraComercio"
            value={formulario.camaraComercio}
            onChange={manejarArchivo}
            disabled={bloqueado}
            error={errores.camaraComercio}
          />
          {/* El contrato no se adjunta al registrar: se genera desde el listado de clientes y se sube firmado. */}
          {cliente && (
            <DocumentoAdjunto
              titulo="Contrato"
              name="contrato"
              value={formulario.contrato}
              onChange={manejarArchivo}
              disabled={bloqueado}
              error={errores.contrato}
            />
          )}
        </div>
      </section>

      {errores.general && <span className="err">{errores.general}</span>}

      <div className="form-acciones-cliente">
        <button type="button" className="btn-cancelar-cliente" onClick={() => onCancelar?.()}>
          Cancelar
        </button>
        <button type="submit" className="btn-guardar-cliente" disabled={enviando}>
          {enviando ? "Guardando..." : soloEstado ? "Guardar estado" : cliente ? "Actualizar cliente" : "Registrar cliente"}
        </button>
      </div>
    </form>
  );
}
