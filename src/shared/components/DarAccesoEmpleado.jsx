import { useState } from "react";
import Modal from "@/shared/components/Modal.jsx";
import { BotonIcono } from "@/shared/components/Tabla.jsx";
import { validarFormulario } from "@/shared/utils/validaciones.js";
import { conflictoIdentidad } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { useListaValidacion } from "@/shared/hooks/useListaValidacion.js";

// Cargos de los empleados que inician sesión: cada uno es un rol del sistema (igual que en EmpleadoForm).
const CARGOS_ACCESO = ["Contador", "Abogado", "Subadministrador"];

/**
 * Botón para darle acceso al sistema a un empleado normal. Abre una ventana donde el administrador elige el cargo (= rol), confirma
 * el correo con el que va a iniciar sesión y define su contraseña. onConfirmar(datos) devuelve { ok, error, campo }: si falló, el
 * mensaje se muestra en el campo que corresponde y la ventana no se cierra; si salió bien, se cierra.
 *
 * La ventana (y las listas que usa para avisar de repetidos) solo existe mientras está abierta: así una lista con muchas filas
 * no carga nada por cada botón.
 */
export default function DarAccesoEmpleado({ empleado, onConfirmar }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <BotonIcono icono="usuarioMas" titulo="Dar acceso al sistema" tono="dorado" onClick={() => setAbierto(true)} />
      {abierto && <VentanaAcceso empleado={empleado} onConfirmar={onConfirmar} onCerrar={() => setAbierto(false)} />}
    </>
  );
}

// Ventana compartida: «Dar acceso» a un empleado y «Convertir cliente en empleado» (cliente = true cambia los textos).
export function VentanaAcceso({ empleado, onConfirmar, onCerrar, cliente = false }) {
  const [cargo, setCargo] = useState(CARGOS_ACCESO.includes(empleado.cargo) ? empleado.cargo : "");
  const [correo, setCorreo] = useState(empleado.correo || "");
  const [enviando, setEnviando] = useState(false);

  // Listas para avisar EN VIVO si el correo ya lo usa otro usuario o empleado (el servidor igual lo revisa al guardar).
  const usuarios = useListaValidacion("/usuarios");
  const empleados = useListaValidacion("/empleados");

  const calcularErrores = (v) => {
    const e = validarFormulario(v, { correo: { requerido: true, tipo: "email", longitudMax: 150 } });
    if (!CARGOS_ACCESO.includes(v.cargo)) e.cargo = "Elige el cargo: Contador, Abogado o Subadministrador";
    if (!String(v.correo).trim()) e.correo = "El correo es obligatorio: es con el que inicia sesión";

    // El correo (y el nombre) no pueden chocar con otro usuario ni con otro empleado.
    if (String(v.correo).trim() && !e.correo) {
      const otros = [
        ...usuarios.map((u) => ({ nombre: u.nombre_completo, correo: u.correo, origen: "usuario" })),
        ...empleados.filter((x) => x.id_empleado !== empleado.id_empleado).map((x) => ({ nombre: x.nombre_completo, correo: x.correo, origen: "empleado" })),
      ];
      const choque = conflictoIdentidad({ nombre: empleado.nombre_completo, correo: v.correo }, otros);
      if (choque) e[choque.campo === "correo" ? "correo" : "general"] = choque.mensaje;
    }

    return e;
  };

  const { errores, alCambiar, validar, errorServidor } = useErroresVivo({ cargo, correo }, calcularErrores);

  const enviar = async (ev) => {
    ev.preventDefault();
    if (enviando) return;
    if (Object.keys(validar()).length > 0) return;
    setEnviando(true);
    const r = await onConfirmar({ cargo, correo: correo.trim() });
    setEnviando(false);
    if (r && r.ok === false) errorServidor(["cargo", "correo"].includes(r.campo) ? r.campo : "general", r.error);
    else onCerrar();
  };

  return (
    <Modal titulo={cliente ? "Convertir en empleado con acceso" : "Dar acceso al sistema"} subtitulo={empleado.nombre_completo} ancho={620} onCerrar={onCerrar}>
      <form className="empleado-form" onSubmit={enviar} onChange={alCambiar} onBlur={alCambiar} noValidate>
        <section className="form-seccion">
          <div className="form-seccion-titulo">
            {cliente ? (
              <p>
                Se creará un empleado con los datos del cliente (nombre, documento, teléfono y dirección), con su usuario: el correo de
                abajo y el rol de su cargo. Seguirá siendo cliente (no se borra nada) y aparecerá en la lista «Empleados con acceso al
                sistema» y en Usuarios. Le llegará un código al correo: con él confirma su correo y crea su propia contraseña; hasta
                entonces su usuario queda inactivo.
              </p>
            ) : (
              <p>
                Se creará su usuario con este correo y el rol de su cargo; el empleado pasará a la lista «Empleados con acceso al
                sistema» y su usuario aparecerá en Usuarios. Su cargo
                {empleado.cargo ? ` actual («${empleado.cargo}»)` : ""} pasará a ser el que elijas: en un empleado con acceso, el cargo es
                su rol. Le llegará un código al correo: con él confirma su correo y crea su propia contraseña; hasta entonces su usuario
                queda inactivo.
              </p>
            )}
          </div>

          <div className="form-grid">
            <div className="form-campo">
              <label htmlFor="acceso_cargo">Cargo</label>
              <select id="acceso_cargo" name="cargo" value={cargo} onChange={(e) => setCargo(e.target.value)}>
                <option value="">Selecciona el cargo</option>
                {CARGOS_ACCESO.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {errores.cargo && <span className="err">{errores.cargo}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="acceso_correo">Correo electrónico (con el que inicia sesión)</label>
              <input
                id="acceso_correo"
                name="correo"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="Ingrese el correo electrónico"
              />
              {errores.correo && <span className="err">{errores.correo}</span>}
            </div>

          </div>
        </section>

        {errores.general && <span className="err">{errores.general}</span>}

        <div className="form-acciones-empleado">
          <button type="button" className="btn-cancelar-empleado" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn-guardar-empleado" disabled={enviando}>
            {enviando ? (cliente ? "Convirtiendo..." : "Dando acceso...") : cliente ? "Convertir en empleado" : "Dar acceso"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
