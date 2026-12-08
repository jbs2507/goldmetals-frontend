import React, { useEffect, useState } from "react";
import { archivoElegido, filtrarSoloDigitos, filtrarSoloLetras, validarFormulario, validarNumeroDocumento } from "@/shared/utils/validaciones.js";
import DocumentoAdjunto from "@/shared/components/DocumentoAdjunto.jsx";
import { documentoDe } from "@/shared/services/documentos.js";
import { cargarPaises } from "@/shared/services/paises.js";
import {
  TIPOS_DOCUMENTO,
  tipoDocumentoSoloDigitos,
  tiposDocumentoProveedor,
  documentoProveedorPorDefecto,
} from "@/shared/utils/tiposDocumento.js";
import { documentoRepetidoEnLista } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { useListaValidacion } from "@/shared/hooks/useListaValidacion.js";

// Mismos datos que un cliente: contacto, país, ciudad, dirección y, en personas jurídicas, el representante legal.
const reglasProveedor = (tipoDocumento, esJuridica) => ({
  tipo_proveedor: { requerido: true },
  razon_social: { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 200 },
  tipo_documento: { requerido: true },
  numero_documento: { requerido: true, soloDigitos: tipoDocumentoSoloDigitos(tipoDocumento) },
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

const ProveedorForm = ({
  modo = "registrar",
  proveedor = {},
  onSubmit,
  onCancelar,
}) => {
  const esConsulta = modo === "consultar";

  const [formulario, setFormulario] = useState({
    tipo_proveedor: proveedor.tipo_proveedor || "",
    razon_social: proveedor.razon_social || "",
    tipo_documento: proveedor.tipo_documento || documentoProveedorPorDefecto(proveedor.tipo_proveedor),
    numero_documento: proveedor.numero_documento || "",
    representante_nombre: proveedor.representante_nombre || "",
    representante_correo: proveedor.representante_correo || "",
    representante_documento: proveedor.representante_documento || "",
    ciudad: proveedor.ciudad || "",
    direccion: proveedor.direccion || "",
    pais: proveedor.pais || "",
    telefono: proveedor.telefono || "",
    correo: proveedor.correo || "",
    estado: proveedor.estado || "ACTIVO",
  });
  const [documentos, setDocumentos] = useState({
    // Los documentos ya guardados llegan con el proveedor ({ id_documento, nombre_archivo }); uno nuevo es un File.
    camaraComercio: documentoDe(proveedor, "CAMARA_COMERCIO"),
    rut: documentoDe(proveedor, "RUT"),
    certificadoRucom: documentoDe(proveedor, "RUCOM"),
  });
  const [erroresArchivo, setErroresArchivo] = useState({}); // errores de los PDF elegidos (formato, peso...)
  const [enviando, setEnviando] = useState(false);

  // Proveedores ya registrados: para avisar EN VIVO si el documento ya existe.
  const proveedores = useListaValidacion("/proveedores");

  // Todas las reglas en un solo lugar: se revisan mientras se escribe y otra vez al guardar.
  const calcularErrores = (v) => {
    const e = validarFormulario(v, reglasProveedor(v.tipo_documento, v.tipo_proveedor === "JURIDICA"));

    // Formato del número y que no lo tenga ya otro proveedor.
    if (!e.numero_documento) {
      const errFormato = validarNumeroDocumento(v.tipo_documento, v.numero_documento);
      if (errFormato) e.numero_documento = errFormato;
      else {
        const repetido = documentoRepetidoEnLista(proveedores, {
          tipoDocumento: v.tipo_documento,
          numero: v.numero_documento,
          campoId: "id_proveedor",
          idActual: proveedor?.id_proveedor,
        });
        if (repetido) e.numero_documento = `Este documento ya está registrado${repetido.razon_social ? ` a nombre de ${repetido.razon_social}` : ""}`;
      }
    }

    if (!esConsulta && modo !== "editar") {
      if (!documentos.camaraComercio) e.camaraComercio = "Adjunte la Cámara de Comercio";
      if (!documentos.rut) e.rut = "Adjunte el RUT";
      if (!documentos.certificadoRucom) e.certificadoRucom = "Adjunte el RUCOM";
    }
    return e;
  };

  const { errores: erroresVivos, alCambiar, destocar, validar, errorServidor } = useErroresVivo(
    { ...formulario, ...documentos },
    calcularErrores
  );
  const errores = { ...erroresVivos, ...erroresArchivo };
  // Lista de países que llega de la API (no se agregan a mano).
  const [paises, setPaises] = useState([]);
  const [cargandoPaises, setCargandoPaises] = useState(true);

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

  // Si el proveedor ya tenía un país guardado que no viene en la lista, se conserva.
  const opcionesPais =
    formulario.pais && !paises.includes(formulario.pais) ? [formulario.pais, ...paises] : paises;

  // Tipos de documento que corresponden al tipo de persona elegido.
  // Si un proveedor ya guardado trae otro tipo, se conserva para que no se pierda.
  const opcionesDocumento = tiposDocumentoProveedor(formulario.tipo_proveedor);
  if (formulario.tipo_documento && !opcionesDocumento.some((t) => t.valor === formulario.tipo_documento)) {
    const actual = TIPOS_DOCUMENTO.find((t) => t.valor === formulario.tipo_documento);
    if (actual) opcionesDocumento.push(actual);
  }
  const esNatural = formulario.tipo_proveedor === "NATURAL";
  const esJuridica = formulario.tipo_proveedor === "JURIDICA";

  const handleChange = (e) => {
    const { name, value } = e.target;
    const limpio =
      name === "razon_social" || name === "representante_nombre"
        ? filtrarSoloLetras(value)
        : name === "telefono" || name === "representante_documento"
        ? filtrarSoloDigitos(value)
        : name === "numero_documento"
        ? (tipoDocumentoSoloDigitos(formulario.tipo_documento) ? filtrarSoloDigitos(value) : filtrarAlfanumerico(value))
        : value;

    // Al elegir o cambiar el tipo de persona se propone su documento habitual
    // y se limpia el número, porque cada tipo de persona tiene sus propios documentos.
    if (name === "tipo_proveedor") {
      destocar("numero_documento");
      setFormulario((actual) => ({
        ...actual,
        tipo_proveedor: value,
        tipo_documento: documentoProveedorPorDefecto(value),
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
    setDocumentos((prev) => ({ ...prev, [name]: archivo }));
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;

    const nuevosErrores = validar();
    if (Object.keys(nuevosErrores).length > 0 || Object.values(erroresArchivo).some(Boolean)) return;

    // onSubmit guarda en la base de datos y devuelve { ok, error, campo, estado }: si falló, se muestra el mensaje
    // junto al campo que corresponde (un 409 es documento repetido) o, si no hay campo, sobre los botones.
    if (onSubmit) {
      setEnviando(true);
      const r = await onSubmit({
        ...formulario,
        razon_social: formulario.razon_social.trim(),
        // Solo los que se acaban de elegir (los ya guardados no se vuelven a subir).
        archivos: [
          ["CAMARA_COMERCIO", documentos.camaraComercio],
          ["RUT", documentos.rut],
          ["RUCOM", documentos.certificadoRucom],
        ]
          .filter(([, archivo]) => archivo instanceof Blob)
          .map(([tipo, archivo]) => ({ tipo, archivo })),
      });
      setEnviando(false);
      if (r && r.ok === false) {
        const campo = r.campo && r.campo in formulario ? r.campo : r.estado === 409 ? "numero_documento" : "general";
        errorServidor(campo, r.error);
      }
    }
  };

  return (
    <form className="proveedor-form" onSubmit={manejarSubmit} onChange={alCambiar} onBlur={alCambiar}>
      <div className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Información general</h2>
          <p>Datos básicos del proveedor</p>
        </div>

        <div className="form-grid">
          <div className="form-campo">
            <label>Tipo de proveedor *</label>
            <select
              name="tipo_proveedor"
              value={formulario.tipo_proveedor}
              onChange={handleChange}
              disabled={esConsulta}
            >
              <option value="">Seleccionar tipo de persona</option>
              <option value="JURIDICA">Persona jurídica</option>
              <option value="NATURAL">Persona natural</option>
            </select>
            {errores.tipo_proveedor && <span className="err">{errores.tipo_proveedor}</span>}
          </div>

          {/* Primero solo el tipo de persona; al elegirlo aparece el resto de datos */}
          {formulario.tipo_proveedor && (
            <>
              <div className="form-campo">
                <label>Tipo de documento</label>
                <select
                  name="tipo_documento"
                  value={formulario.tipo_documento}
                  onChange={handleChange}
                  disabled={esConsulta}
                  required
                >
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
                  disabled={esConsulta}
                />
                {errores.numero_documento && <span className="err">{errores.numero_documento}</span>}
              </div>

              <div className="form-campo">
                <label>{esNatural ? "Nombre *" : "Razón social *"}</label>
                <input
                  type="text"
                  name="razon_social"
                  value={formulario.razon_social}
                  onChange={handleChange}
                  placeholder={esNatural ? "Ingrese el nombre" : "Ingrese la razón social"}
                  disabled={esConsulta}
                />
                {errores.razon_social && <span className="err">{errores.razon_social}</span>}
              </div>

              <div className="form-campo">
                <label>Número de teléfono *</label>
                <input
                  type="text"
                  name="telefono"
                  value={formulario.telefono}
                  onChange={handleChange}
                  placeholder="Ingrese el número de teléfono"
                  disabled={esConsulta}
                />
                {errores.telefono && <span className="err">{errores.telefono}</span>}
              </div>

              {esJuridica && (
                <>
                  <div className="form-campo">
                    <label>Nombre del representante legal *</label>
                    <input
                      type="text"
                      name="representante_nombre"
                      value={formulario.representante_nombre}
                      onChange={handleChange}
                      placeholder="Ingrese el nombre del representante legal"
                      disabled={esConsulta}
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
                      disabled={esConsulta}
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
                      placeholder="Opcional"
                      disabled={esConsulta}
                    />
                    {errores.representante_documento && <span className="err">{errores.representante_documento}</span>}
                  </div>
                </>
              )}

              <div className="form-campo">
                <label>País *</label>
                <select name="pais" value={formulario.pais} onChange={handleChange} disabled={esConsulta || cargandoPaises}>
                  <option value="">{cargandoPaises ? "Cargando países..." : "Seleccione el país"}</option>
                  {opcionesPais.map((pais) => (
                    <option key={pais} value={pais}>{pais}</option>
                  ))}
                </select>
                {errores.pais && <span className="err">{errores.pais}</span>}
              </div>

              <div className="form-campo">
                <label>{esJuridica ? "Correo electrónico de la empresa *" : "Correo electrónico *"}</label>
                <input
                  type="email"
                  name="correo"
                  value={formulario.correo}
                  onChange={handleChange}
                  placeholder={esJuridica ? "Ingrese el correo electrónico de la empresa" : "Ingrese el correo electrónico"}
                  disabled={esConsulta}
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
                  disabled={esConsulta}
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
                  placeholder="Opcional"
                  disabled={esConsulta}
                />
                {errores.direccion && <span className="err">{errores.direccion}</span>}
              </div>
            </>
          )}

          {modo === "editar" && (
            <div className="form-campo">
              <label>Estado</label>
              <select name="estado" value={formulario.estado} onChange={handleChange} required>
                <option value="ACTIVO">Activo</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Documentos legales</h2>
          <p>Adjunta los documentos correspondientes. El botón abre la biblioteca de archivos.</p>
        </div>

        <div className="documentos-unificados-grid">
          <DocumentoAdjunto
            titulo="Cámara de Comercio"
            name="camaraComercio"
            value={documentos.camaraComercio}
            onChange={manejarArchivo}
            disabled={esConsulta}
            error={errores.camaraComercio}
          />
          <DocumentoAdjunto
            titulo="RUT"
            name="rut"
            value={documentos.rut}
            onChange={manejarArchivo}
            disabled={esConsulta}
            error={errores.rut}
          />
          <DocumentoAdjunto
            titulo="RUCOM"
            name="certificadoRucom"
            value={documentos.certificadoRucom}
            onChange={manejarArchivo}
            disabled={esConsulta}
            error={errores.certificadoRucom}
          />
        </div>
      </div>

      {errores.general && <span className="err">{errores.general}</span>}

      {!esConsulta && (
        <div className="form-acciones-proveedor">
          <button type="button" className="btn-cancelar-proveedor" onClick={() => onCancelar?.()}>
            Cancelar
          </button>
          <button type="submit" className="btn-guardar-proveedor" disabled={enviando}>
            {enviando ? "Guardando..." : modo === "editar" ? "Actualizar proveedor" : "Guardar proveedor"}
          </button>
        </div>
      )}
    </form>
  );
};

export default ProveedorForm;
