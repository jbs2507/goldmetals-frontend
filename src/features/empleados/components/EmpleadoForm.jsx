import { useEffect, useState } from "react";
import { filtrarSoloDigitos, filtrarSoloLetras, maxFecha, validarCampo, validarFormulario, validarNumeroDocumento } from "@/shared/utils/validaciones.js";
import { TIPOS_DOCUMENTO, tipoDocumentoSoloDigitos } from "@/shared/utils/tiposDocumento.js";
import { conflictoIdentidad, documentoRepetidoEnLista, mismoTexto } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { useListaValidacion } from "@/shared/hooks/useListaValidacion.js";

// Cargos de los empleados que inician sesión: cada uno es un rol del sistema (el usuario se crea con ese rol).
const CARGOS_ACCESO = ["Contador", "Abogado", "Subadministrador"];

const DATOS_EMPLEADO_VACIOS = {
  nombre_completo: "",
  tipo_documento: "CC",
  numero_documento: "",
  telefono: "",
  cargo: "",
  direccion: "",
  correo: "",
  estado: "ACTIVO",
};

const REGLAS_EMPLEADO = {
  nombre_completo: { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 150 },
  tipo_documento: { requerido: true },
  numero_documento: { requerido: true },
  fecha_ingreso: { requerido: true, tipo: "date" },
  telefono: { soloDigitos: true, telefono: true },
  cargo: { requerido: true, longitudMin: 3, longitudMax: 100 },
  direccion: { longitudMax: 255 },
  correo: { tipo: "email", longitudMax: 150 },
};

export default function EmpleadoForm({
  datosIniciales = DATOS_EMPLEADO_VACIOS,
  onSubmit,
  onCancel,
  modoEdicion = false,
  conAcceso = false, // true: empleado con acceso al sistema (cargo = rol, correo obligatorio y, al registrar, contraseña)
}) {
  const [formulario, setFormulario] = useState(() => ({
    nombre_completo: datosIniciales?.nombre_completo || "",
    tipo_documento: datosIniciales?.tipo_documento || "CC",
    numero_documento: datosIniciales?.numero_documento || "",
    telefono: datosIniciales?.telefono || "",
    cargo: datosIniciales?.cargo || "",
    direccion: datosIniciales?.direccion || "",
    correo: datosIniciales?.correo || "",
    fecha_ingreso: datosIniciales?.fecha_ingreso || "",
    fecha_finalizacion: datosIniciales?.fecha_finalizacion || "",
    estado: datosIniciales?.estado || "ACTIVO",
  }));

  // Si datosIniciales llega o cambia después del montaje (por ejemplo,
  // cuando el empleado a editar se carga de forma asíncrona), se
  // sincroniza el formulario para no dejar los campos en blanco.
  useEffect(() => {
    if (!datosIniciales) return;
    setFormulario({
      nombre_completo: datosIniciales.nombre_completo || "",
      tipo_documento: datosIniciales.tipo_documento || "CC",
      numero_documento: datosIniciales.numero_documento || "",
      telefono: datosIniciales.telefono || "",
      cargo: datosIniciales.cargo || "",
      direccion: datosIniciales.direccion || "",
      correo: datosIniciales.correo || "",
      fecha_ingreso: datosIniciales.fecha_ingreso || "",
      fecha_finalizacion: datosIniciales.fecha_finalizacion || "",
      estado: datosIniciales.estado || "ACTIVO",
    });
  }, [datosIniciales]);

  const [enviando, setEnviando] = useState(false);
  // Al registrar un empleado con acceso NO se pide contraseña: la crea él mismo al confirmar el código que le llega al correo.
  const registraConAcceso = conAcceso && !modoEdicion;

  // Listas para avisar EN VIVO si el documento, el correo o el nombre ya están registrados.
  const empleados = useListaValidacion("/empleados");
  const usuarios = useListaValidacion("/usuarios");
  const idEmpleado = datosIniciales?.id_empleado ?? null;
  const idUsuarioVinculado = datosIniciales?.id_usuario ?? null;

  // Todas las reglas del formulario en un solo lugar: se revisan mientras se escribe y otra vez al guardar.
  const calcularErrores = (v) => {
    // La fecha de ingreso no puede ser posterior a hoy; al editar solo se revisa si se cambió.
    const e = validarFormulario(v, {
      ...REGLAS_EMPLEADO,
      fecha_ingreso: { ...REGLAS_EMPLEADO.fecha_ingreso, valorOriginal: modoEdicion ? datosIniciales?.fecha_ingreso : undefined },
    });

    // Empleado con acceso: el cargo es uno de los roles, el correo es obligatorio (es su usuario) (la contraseña la crea él al confirmar su correo).
    if (conAcceso) {
      if (!CARGOS_ACCESO.includes(v.cargo)) e.cargo = "Elige el cargo: Contador, Abogado o Subadministrador";
      if (!String(v.correo).trim()) e.correo = "El correo es obligatorio: es con el que inicia sesión";
    }

    // Número de documento: formato y que no lo tenga ya otro empleado.
    if (!e.numero_documento) {
      const errFormato = validarNumeroDocumento(v.tipo_documento, v.numero_documento);
      if (errFormato) e.numero_documento = errFormato;
      else {
        const repetido = documentoRepetidoEnLista(empleados, {
          tipoDocumento: v.tipo_documento,
          numero: v.numero_documento,
          campoId: "id_empleado",
          idActual: idEmpleado,
        });
        if (repetido) {
          e.numero_documento = `Este documento ya está registrado${repetido.nombre_completo ? ` a nombre de ${repetido.nombre_completo}` : ""}`;
        }
      }
    }

    // Nombre y correo no pueden chocar con otro usuario o empleado (al editar, solo si cambiaron).
    const cambioIdentidad =
      !modoEdicion ||
      !mismoTexto(v.nombre_completo, datosIniciales?.nombre_completo) ||
      !mismoTexto(v.correo, datosIniciales?.correo);
    if (cambioIdentidad && String(v.correo).trim() && !e.correo) {
      const otros = [
        ...usuarios
          .filter((u) => idUsuarioVinculado === null || u.id_usuario !== idUsuarioVinculado)
          .map((u) => ({ nombre: u.nombre_completo, correo: u.correo, origen: "usuario" })),
        ...empleados
          .filter((x) => x.id_empleado !== idEmpleado && !(idUsuarioVinculado !== null && x.id_usuario === idUsuarioVinculado))
          .map((x) => ({ nombre: x.nombre_completo, correo: x.correo, origen: "empleado" })),
      ];
      const choque = conflictoIdentidad({ nombre: v.nombre_completo, correo: v.correo }, otros);
      if (choque && !e[choque.campo]) e[choque.campo] = choque.mensaje;
    }

    if (v.fecha_finalizacion && v.fecha_ingreso && v.fecha_finalizacion < v.fecha_ingreso) {
      e.fecha_finalizacion = "La fecha de finalización no puede ser anterior a la de ingreso";
    }
    // La fecha de finalización debe ser una fecha real, y quien ya terminó no puede seguir activo.
    if (v.fecha_finalizacion && !e.fecha_finalizacion) {
      const errFin = validarCampo(v.fecha_finalizacion, { tipo: "date", valorOriginal: datosIniciales?.fecha_finalizacion });
      if (errFin) e.fecha_finalizacion = errFin;
      else if (v.estado === "ACTIVO") {
        e.fecha_finalizacion = "Un empleado activo no puede tener fecha de finalización: cambia el estado a INACTIVO";
      }
    }
    return e;
  };

  const { errores, alCambiar, validar, errorServidor } = useErroresVivo(
    formulario,
    calcularErrores
  );

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    const limpio =
      name === "nombre_completo"
        ? filtrarSoloLetras(value)
        : name === "telefono"
        ? filtrarSoloDigitos(value)
        : name === "numero_documento"
        ? (tipoDocumentoSoloDigitos(formulario.tipo_documento) ? filtrarSoloDigitos(value) : value)
        : value;

    setFormulario((prev) => ({
      ...prev,
      [name]: limpio,
    }));
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;

    const nuevosErrores = validar();
    if (Object.keys(nuevosErrores).length > 0) return;

    // onSubmit guarda en la base de datos y devuelve { ok, error, campo, estado }: si falló, se muestra el mensaje
    // junto al campo que corresponde (un 409 es documento repetido) o, si no hay campo, sobre los botones.
    setEnviando(true);
    const r = await onSubmit({
      ...formulario,
      ...(registraConAcceso ? { con_acceso: true } : {}),
    });
    setEnviando(false);
    if (r && r.ok === false) {
      const campo = r.campo && (r.campo in formulario) ? r.campo : r.estado === 409 ? "numero_documento" : "general";
      errorServidor(campo, r.error);
    }
  };

  return (
    <form
      className="empleado-form"
      onSubmit={manejarSubmit}
      onChange={alCambiar}
      onBlur={alCambiar}
    >

      <section className="form-seccion">

        <div className="form-seccion-titulo">
          <h2>
            {modoEdicion
              ? "Actualizar información"
              : "Información del empleado"}
          </h2>

          <p>
            {conAcceso && !modoEdicion
              ? "Al registrarlo se crea su usuario con este correo, la contraseña que definas aquí y el rol de su cargo. Le llegará un código al correo: hasta que lo escriba, su usuario queda inactivo. Compártele la contraseña de forma segura."
              : conAcceso
              ? "Los cambios de nombre, correo, teléfono, cargo y estado también se aplican a su usuario."
              : "Completa los datos correspondientes al empleado."}
          </p>
        </div>

        <div className="form-grid">

          {/* TIPO DE DOCUMENTO */}
          <div className="form-campo">

            <label htmlFor="tipo_documento">
              Tipo de documento
            </label>

            <select
              id="tipo_documento"
              name="tipo_documento"
              value={formulario.tipo_documento}
              onChange={(e) => {
                const tipo = e.target.value;
                setFormulario((prev) => ({
                  ...prev,
                  tipo_documento: tipo,
                  numero_documento: tipoDocumentoSoloDigitos(tipo)
                    ? filtrarSoloDigitos(prev.numero_documento)
                    : prev.numero_documento,
                }));
              }}
            >
              {TIPOS_DOCUMENTO.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.etiqueta}
                </option>
              ))}
            </select>
            {errores.tipo_documento && <span className="err">{errores.tipo_documento}</span>}

          </div>

          {/* DOCUMENTO */}
          <div className="form-campo">

            <label htmlFor="numero_documento">
              Número de documento
            </label>

            <input
              id="numero_documento"
              name="numero_documento"
              type="text"
              value={formulario.numero_documento}
              onChange={manejarCambio}
              placeholder="Ingrese el número de documento"
            />
            {errores.numero_documento && <span className="err">{errores.numero_documento}</span>}

          </div>

          {/* NOMBRE */}
          <div className="form-campo">

            <label htmlFor="nombre_completo">
              Nombre completo
            </label>

            <input
              id="nombre_completo"
              name="nombre_completo"
              type="text"
              value={formulario.nombre_completo}
              onChange={manejarCambio}
              placeholder="Ingrese el nombre completo"
              required
            />
            {errores.nombre_completo && <span className="err">{errores.nombre_completo}</span>}

          </div>

          {/* TELÉFONO */}
          <div className="form-campo">

            <label htmlFor="telefono">
              Teléfono
            </label>

            <input
              id="telefono"
              name="telefono"
              type="text"
              value={formulario.telefono}
              onChange={manejarCambio}
              placeholder="Ingrese el teléfono"
            />
            {errores.telefono && <span className="err">{errores.telefono}</span>}

          </div>

          {/* DIRECCIÓN */}
          <div className="form-campo">

            <label htmlFor="direccion">
              Dirección
            </label>

            <input
              id="direccion"
              name="direccion"
              type="text"
              value={formulario.direccion}
              onChange={manejarCambio}
              placeholder="Ingrese la dirección"
            />

          </div>

          {/* CARGO */}
          <div className="form-campo">

            <label htmlFor="cargo">
              Cargo
            </label>

            {conAcceso ? (
              <select
                id="cargo"
                name="cargo"
                value={formulario.cargo}
                onChange={manejarCambio}
                required
              >
                <option value="">Selecciona el cargo</option>
                {CARGOS_ACCESO.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            ) : (
              <input
                id="cargo"
                name="cargo"
                type="text"
                value={formulario.cargo}
                onChange={manejarCambio}
                placeholder="Ingrese el cargo"
                required
              />
            )}
            {errores.cargo && <span className="err">{errores.cargo}</span>}

          </div>

          {/* CORREO */}
          <div className="form-campo">

            <label htmlFor="correo">
              {conAcceso ? "Correo electrónico (con el que inicia sesión)" : "Correo electrónico"}
            </label>

            <input
              id="correo"
              name="correo"
              type="email"
              value={formulario.correo}
              onChange={manejarCambio}
              placeholder="Ingrese el correo electrónico"
              required={conAcceso}
            />
            {errores.correo && <span className="err">{errores.correo}</span>}

          </div>

          {/* FECHA DE INGRESO */}
          <div className="form-campo">

            <label htmlFor="fecha_ingreso">
              Fecha de ingreso
            </label>

            <input
              id="fecha_ingreso"
              name="fecha_ingreso"
              type="date"
              max={maxFecha(modoEdicion ? datosIniciales?.fecha_ingreso : undefined)}
              value={formulario.fecha_ingreso}
              onChange={manejarCambio}
              required
            />
            {errores.fecha_ingreso && <span className="err">{errores.fecha_ingreso}</span>}

          </div>

          {/* FECHA DE FINALIZACIÓN (solo al editar) */}
          {modoEdicion && (
            <div className="form-campo">

              <label htmlFor="fecha_finalizacion">
                Fecha de finalización (si ya no trabaja aquí)
              </label>

              <input
                id="fecha_finalizacion"
                name="fecha_finalizacion"
                type="date"
                min={formulario.fecha_ingreso || undefined}
                max={maxFecha(datosIniciales?.fecha_finalizacion)}
                value={formulario.fecha_finalizacion}
                onChange={manejarCambio}
              />
              {errores.fecha_finalizacion && <span className="err">{errores.fecha_finalizacion}</span>}

            </div>
          )}

          {modoEdicion && (
            <div className="form-campo">
              <label htmlFor="estado">Estado</label>
              <select id="estado" name="estado" value={formulario.estado} onChange={manejarCambio}>
                <option value="ACTIVO">ACTIVO</option>
                <option value="INACTIVO">INACTIVO</option>
              </select>
            </div>
          )}


        </div>

      </section>

      {errores.general && <span className="err">{errores.general}</span>}

      {/* ACCIONES */}
      <div className="form-acciones-empleado">

        <button
          type="button"
          className="btn-cancelar-empleado"
          onClick={() => onCancel?.()}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className="btn-guardar-empleado"
          disabled={enviando}
        >
          {enviando
            ? "Guardando..."
            : modoEdicion
            ? "Guardar cambios"
            : "Registrar empleado"}
        </button>

      </div>

    </form>
  );
}