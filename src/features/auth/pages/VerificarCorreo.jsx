import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import AuthLayout from "@/features/auth/components/AuthLayout.jsx";
import { validarContrasenaNueva } from "@/shared/utils/validaciones.js";
import { CoincidenciaContrasena, ReglasContrasena } from "@/features/auth/components/ReglasContrasena.jsx";
import { reenviarCodigo, verificarCorreo } from "@/features/auth/services/verificacion.js";

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ESPERA_REENVIO_SEG = 60; // igual que el backend: no se manda otro código antes de un minuto

// Pantalla pública: el empleado nuevo escribe el código de 6 dígitos que le llegó al correo y su cuenta se activa.
export default function VerificarCorreo() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  // El correo viene prellenado desde el enlace del mensaje (?correo=) o desde el login.
  const [correo, setCorreo] = useState(() => params.get("correo") || location.state?.correo || "");
  const [codigo, setCodigo] = useState("");
  // El empleado crea su contraseña aquí mismo, junto con el código (el administrador no se la pone).
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [espera, setEspera] = useState(0);

  // El enlace del correo no se deja en la barra del navegador.
  useEffect(() => {
    if (params.get("correo")) navigate("/verificar-correo", { replace: true, state: { correo: params.get("correo") } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cuenta regresiva del botón "Reenviar código".
  useEffect(() => {
    if (espera <= 0) return undefined;
    const reloj = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(reloj);
  }, [espera]);

  function validarCorreo() {
    if (!correo.trim()) return "Ingresa tu correo";
    if (!RE_CORREO.test(correo.trim())) return "El correo no es válido";
    return "";
  }

  async function enviar(ev) {
    ev.preventDefault();
    setAviso("");

    const e = {};
    const errCorreo = validarCorreo();
    if (errCorreo) e.correo = errCorreo;
    if (!/^\d{6}$/.test(codigo)) e.codigo = "Escribe el código de 6 dígitos que te enviamos";
    const errClave = validarContrasenaNueva(contrasena);
    if (errClave) e.contrasena = errClave;
    else if (contrasena !== confirmacion) e.confirmacion = "Las contraseñas no coinciden";
    setErrores(e);
    if (Object.keys(e).length) return;

    setCargando(true);
    const r = await verificarCorreo(correo.trim(), codigo, contrasena);
    setCargando(false);

    if (!r.ok) {
      setErrores(["codigo", "correo", "contrasena"].includes(r.campo) ? { [r.campo]: r.error } : { general: r.error });
      return;
    }
    navigate("/ingresar", { replace: true, state: { correo: correo.trim(), pendiente: r.datos.mensaje } });
  }

  async function reenviar() {
    setAviso("");
    const errCorreo = validarCorreo();
    if (errCorreo) return setErrores({ correo: errCorreo });
    setErrores({});

    setReenviando(true);
    const r = await reenviarCodigo(correo.trim());
    setReenviando(false);

    if (!r.ok) return setErrores({ general: r.error });
    setCodigo("");
    setEspera(ESPERA_REENVIO_SEG);
    setAviso(r.datos.mensaje);
  }

  return (
    <AuthLayout
      titulo="Confirma tu correo"
      subtitulo="Escribe el código de 6 dígitos que te enviamos y crea tu contraseña para activar tu cuenta"
      pie={
        <>
          ¿Ya confirmaste tu correo? <Link to="/ingresar">Inicia sesión</Link>
        </>
      }
    >
      {aviso && <div className="ok-msg">{aviso}</div>}

      <form className="af" onSubmit={enviar} noValidate>
        <div className={`fi${errores.correo ? " has-error" : ""}`}>
          <label>Correo electrónico</label>
          <input
            type="email"
            placeholder="tucorreo@gmail.com"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="email"
          />
          {errores.correo && <span className="err">{errores.correo}</span>}
        </div>

        <div className={`fi${errores.codigo ? " has-error" : ""}`}>
          <label>Código de confirmación</label>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={6}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
            style={{ letterSpacing: "0.5em", textAlign: "center", fontSize: 22, fontWeight: 700 }}
          />
          {errores.codigo && <span className="err">{errores.codigo}</span>}
        </div>

        {(
          <>
            <div className={`fi${contrasena && validarContrasenaNueva(contrasena) ? " has-error" : ""}`}>
              <label>Crea tu contraseña</label>
              <input
                type="password"
                placeholder="Mínimo 8 caracteres, con letras y números"
                value={contrasena}
                onChange={(e) => {
                  setContrasena(e.target.value);
                  setErrores((prev) => ({ ...prev, contrasena: undefined }));
                }}
                autoComplete="new-password"
              />
              <ReglasContrasena valor={contrasena} />
              {errores.contrasena && (contrasena === "" || !validarContrasenaNueva(contrasena)) && <span className="err">{errores.contrasena}</span>}
            </div>

            <div className={`fi${confirmacion && confirmacion !== contrasena ? " has-error" : ""}`}>
              <label>Confirmar contraseña</label>
              <input
                type="password"
                placeholder="Repite la contraseña"
                value={confirmacion}
                onChange={(e) => setConfirmacion(e.target.value)}
                autoComplete="new-password"
              />
              <CoincidenciaContrasena clave={contrasena} confirmacion={confirmacion} />
              {errores.confirmacion && confirmacion === "" && <span className="err">{errores.confirmacion}</span>}
            </div>
          </>
        )}

        {errores.general && <span className="err">{errores.general}</span>}

        <button className="btn" type="submit" disabled={cargando}>
          {cargando ? "Confirmando..." : "Confirmar y activar cuenta"}
        </button>

        <div className="af-row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="forgot"
            onClick={reenviar}
            disabled={reenviando || espera > 0}
            style={{ background: "none", border: 0, cursor: espera > 0 ? "default" : "pointer", padding: 0 }}
          >
            {reenviando ? "Enviando..." : espera > 0 ? `¿No te llegó? Podrás pedir otro en ${espera} s` : "¿No te llegó? Reenviar código"}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}
