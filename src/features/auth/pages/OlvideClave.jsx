import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "@/features/auth/components/AuthLayout.jsx";
import { solicitarRecuperacion } from "@/features/auth/services/recuperacion.js";
import Captcha, { CAPTCHA_ACTIVO } from "@/features/auth/components/Captcha.jsx";

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function OlvideClave() {
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [captcha, setCaptcha] = useState(null);
  const [reinicios, setReinicios] = useState(0);

  async function enviar(ev) {
    ev.preventDefault();
    setError("");

    if (!correo.trim()) return setError("Ingresa tu correo");
    if (!RE_CORREO.test(correo.trim())) return setError("El correo no es válido");

    if (CAPTCHA_ACTIVO && !captcha) return setError("Espera un momento a que termine la comprobación de seguridad");

    setCargando(true);
    const r = await solicitarRecuperacion(correo.trim(), captcha);
    setCargando(false);
    if (CAPTCHA_ACTIVO) setReinicios((n) => n + 1);

    if (!r.ok) return setError(r.error);
    setMensaje(r.datos.mensaje);
  }

  return (
    <AuthLayout
      titulo="Recupera tu contraseña"
      subtitulo="Escribe tu correo y te enviamos un enlace para crear una nueva"
      pie={
        <>
          ¿Ya la recordaste? <Link to="/ingresar">Inicia sesión</Link>
        </>
      }
    >
      {mensaje ? (
        <div className="ok-msg">{mensaje}</div>
      ) : (
        <form className="af" onSubmit={enviar} noValidate>
          <div className={`fi${error ? " has-error" : ""}`}>
            <label>Correo electrónico</label>
            <input
              type="email"
              placeholder="tucorreo@gmail.com"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              autoComplete="email"
            />
            {error && <span className="err">{error}</span>}
          </div>

          <Captcha onToken={setCaptcha} resetKey={reinicios} />

          <button className="btn" type="submit" disabled={cargando}>
            {cargando ? "Enviando..." : "Enviar enlace"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
