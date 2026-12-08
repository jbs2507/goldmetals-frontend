import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { autenticar } from "@/shared/services/auth.js";
import { useAuth } from "@/shared/hooks/useAuth.js";
import AuthLayout from "@/features/auth/components/AuthLayout.jsx";
import Captcha, { CAPTCHA_ACTIVO } from "@/features/auth/components/Captcha.jsx";

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const navigate = useNavigate();
  const { iniciarSesion } = useAuth();
  const location = useLocation();

  const [correo, setCorreo] = useState(location.state?.correo || "");
  const [clave, setClave] = useState("");
  const [recordarme, setRecordarme] = useState(false);
  const [verClave, setVerClave] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errores, setErrores] = useState({});
  const [sinConfirmar, setSinConfirmar] = useState(false); // su correo aún no está confirmado: se le ofrece escribir el código
  const [pideCodigo, setPideCodigo] = useState(false); // tiene la verificación en dos pasos: falta el código de su app
  const [codigo, setCodigo] = useState("");
  const [captcha, setCaptcha] = useState(null);
  const [reinicios, setReinicios] = useState(0); // cada desafío sirve una sola vez: tras cada intento se pide uno nuevo

  function validar() {
    const e = {};

    if (!correo.trim()) {
      e.correo = "Ingresa tu correo";
    } else if (!RE_CORREO.test(correo)) {
      e.correo = "El correo no es válido";
    }

    if (!clave) {
      e.clave = "Ingresa tu contraseña";
    }

    if (pideCodigo && !codigo.trim()) {
      e.codigo = "Escribe el código de tu app autenticadora";
    }

    if (CAPTCHA_ACTIVO && !pideCodigo && !captcha) {
      e.general = "Espera un momento a que termine la comprobación de seguridad";
    }

    setErrores(e);

    return Object.keys(e).length === 0;
  }

  async function enviar(ev) {
    ev.preventDefault();

    if (!validar()) return;

    setCargando(true);
    const r = await autenticar(correo.trim(), clave, recordarme, {
      ...(pideCodigo ? { codigo_2fa: codigo.trim() } : {}),
      ...(captcha && !pideCodigo ? { captcha } : {}),
    });
    setCargando(false);
    if (CAPTCHA_ACTIVO) setReinicios((n) => n + 1);

    setSinConfirmar(!r.ok && r.codigo === "CORREO_SIN_VERIFICAR");
    if (!r.ok) {
      // El backend responde con un solo mensaje para correo o contraseña incorrectos.
      const campo = r.campo === "contrasena" ? "clave" : r.campo;
      setErrores(campo === "correo" || campo === "clave" ? { [campo]: r.error } : { general: r.error });
      return;
    }

    // Tiene la verificación en dos pasos: se muestra el campo del código y se repite el envío.
    if (r.datos.requiere_2fa) {
      setPideCodigo(true);
      setErrores({});
      return;
    }

    iniciarSesion(r.datos, recordarme);

    // Entrar al Dashboard
    navigate("/dashboard", { replace: true });
  }

  return (
    <AuthLayout
      titulo="Inicia sesión"
      subtitulo="Ingresa tus credenciales para entrar al panel"
    >
      {location.state?.pendiente && (
        <div className="ok-msg">{location.state.pendiente}</div>
      )}

      <form
        className="af"
        onSubmit={enviar}
        noValidate
      >
        {/* =========================================
            CORREO ELECTRÓNICO
        ========================================= */}
        <div
          className={`fi${
            errores.correo ? " has-error" : ""
          }`}
        >
          <label>Correo electrónico</label>

          <input
            type="email"
            placeholder="tucorreo@gmail.com"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="email"
          />

          {errores.correo && (
            <span className="err">
              {errores.correo}
            </span>
          )}
        </div>

        {/* =========================================
            CONTRASEÑA
        ========================================= */}
        <div
          className={`fi${
            errores.clave ? " has-error" : ""
          }`}
        >
          <label>Contraseña</label>

          <div className="fi-pass">
            <input
              type={verClave ? "text" : "password"}
              placeholder="••••••••"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              autoComplete="current-password"
            />

            <button
              type="button"
              onClick={() => setVerClave(!verClave)}
              aria-label={
                verClave
                  ? "Ocultar contraseña"
                  : "Mostrar contraseña"
              }
            >
              {verClave ? (
                /* OJO ABIERTO */
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />

                  <circle
                    cx="12"
                    cy="12"
                    r="3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
              ) : (
                /* OJO CERRADO */
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M3 3l18 18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />

                  <path
                    d="M10.6 5.1A9.9 9.9 0 0 1 12 5c6.5 0 10 7 10 7a18.4 18.4 0 0 1-3.1 3.9M6.2 6.2C3.6 8 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4-.8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
              )}
            </button>
          </div>

          {errores.clave && (
            <span className="err">
              {errores.clave}
            </span>
          )}
        </div>

        {/* =========================================
            RECORDARME / OLVIDÉ MI CONTRASEÑA
        ========================================= */}
        <div className="af-row">
          <label className="remember">
            <input
              type="checkbox"
              checked={recordarme}
              onChange={(e) =>
                setRecordarme(e.target.checked)
              }
            />

            Recordarme
          </label>

          <Link
            to="/olvide-clave"
            className="forgot"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        {/* =========================================
            ERROR GENERAL
        ========================================= */}
        {pideCodigo && (
          <div className={`fi${errores.codigo ? " has-error" : ""}`}>
            <label>Código de verificación</label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="123456"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              autoComplete="one-time-code"
              autoFocus
            />
            <span className="err" style={{ color: "inherit", opacity: 0.75 }}>
              Escribe el código de 6 dígitos de tu app autenticadora (o uno de tus códigos de respaldo).
            </span>
            {errores.codigo && <span className="err">{errores.codigo}</span>}
          </div>
        )}

        {!pideCodigo && <Captcha onToken={setCaptcha} resetKey={reinicios} />}

        {errores.general && (
          <span className="err">
            {errores.general}
          </span>
        )}

        {sinConfirmar && (
          <Link
            to="/verificar-correo"
            state={{ correo: correo.trim() }}
            className="forgot"
          >
            Escribir mi código de confirmación
          </Link>
        )}

        {/* =========================================
            BOTÓN INICIAR SESIÓN
        ========================================= */}
        <button
          className="btn"
          type="submit"
          disabled={cargando}
        >
          {cargando
            ? "Ingresando..."
            : "Iniciar sesión"}
        </button>
      </form>
    </AuthLayout>
  );
}