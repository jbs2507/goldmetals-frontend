import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthLayout from "@/features/auth/components/AuthLayout.jsx";
import { restablecerContrasena, verificarEnlaceRestablecer } from "@/features/auth/services/recuperacion.js";
import { validarContrasenaNueva } from "@/shared/utils/validaciones.js";
import { CoincidenciaContrasena, ReglasContrasena } from "@/features/auth/components/ReglasContrasena.jsx";

export default function RestablecerClave() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // El token se guarda en memoria y se borra de la dirección del navegador: así no queda en el historial ni se copia al compartir la pantalla.
  const [token] = useState(() => params.get("token") || "");
  useEffect(() => {
    if (token) navigate("/restablecer-clave", { replace: true });
  }, [token, navigate]);

  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [ver, setVer] = useState(false);
  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(false);

  // Al abrir el enlace se pregunta al servidor de quién es: así se muestra el nombre y se avisa de una vez si ya venció o se usó.
  const [enlace, setEnlace] = useState({ estado: token ? "verificando" : "invalido", nombre: "", error: "" });
  useEffect(() => {
    if (!token) return undefined;
    let activo = true;
    verificarEnlaceRestablecer(token).then((r) => {
      if (!activo) return;
      setEnlace(r.ok ? { estado: "ok", nombre: r.datos.nombre, error: "" } : { estado: "invalido", nombre: "", error: r.error });
    });
    return () => { activo = false; };
  }, [token]);

  async function enviar(ev) {
    ev.preventDefault();

    const e = {};
    const msgClave = validarContrasenaNueva(clave);
    if (msgClave) e.clave = msgClave;
    if (clave2 !== clave) e.clave2 = "Las contraseñas no coinciden";
    setErrores(e);
    if (Object.keys(e).length) return;

    setCargando(true);
    const r = await restablecerContrasena(token, clave);
    setCargando(false);

    if (!r.ok) {
      setErrores({ general: r.error });
      return;
    }
    navigate("/ingresar", { replace: true, state: { pendiente: r.datos.mensaje } });
  }

  if (enlace.estado === "verificando") {
    return <AuthLayout titulo="Verificando tu enlace" subtitulo="Un momento, por favor..." />;
  }

  if (enlace.estado === "invalido") {
    return (
      <AuthLayout
        titulo="Enlace no válido o vencido"
        subtitulo={enlace.error || "Este enlace está incompleto. Solicita uno nuevo."}
        pie={<Link to="/olvide-clave">Pedir un enlace nuevo</Link>}
      />
    );
  }

  return (
    <AuthLayout
      titulo="Crea tu nueva contraseña"
      subtitulo={
        <>
          Hola, <strong>{enlace.nombre}</strong>. Elige una contraseña nueva: mínimo 8 caracteres, con letras y números.
        </>
      }
      pie={<Link to="/ingresar">Volver a iniciar sesión</Link>}
    >
      <form className="af" onSubmit={enviar} noValidate>
        <div className={`fi${clave && validarContrasenaNueva(clave) ? " has-error" : ""}`}>
          <label>Nueva contraseña</label>
          <input
            type={ver ? "text" : "password"}
            placeholder="••••••••"
            value={clave}
            onChange={(e) => {
              setClave(e.target.value);
              setErrores((prev) => ({ ...prev, clave: undefined, general: undefined }));
            }}
            autoComplete="new-password"
          />
          <ReglasContrasena valor={clave} />
        </div>

        <div className={`fi${clave2 && clave2 !== clave ? " has-error" : ""}`}>
          <label>Confirma la contraseña</label>
          <input
            type={ver ? "text" : "password"}
            placeholder="••••••••"
            value={clave2}
            onChange={(e) => {
              setClave2(e.target.value);
              setErrores((prev) => ({ ...prev, clave2: undefined }));
            }}
            autoComplete="new-password"
          />
          <CoincidenciaContrasena clave={clave} confirmacion={clave2} />
        </div>

        <label className="remember">
          <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} />
          Mostrar contraseñas
        </label>

        {errores.general && (
          <span className="err">
            {errores.general}{" "}
            <Link to="/olvide-clave">Pedir un enlace nuevo</Link>
          </span>
        )}

        <button className="btn" type="submit" disabled={cargando}>
          {cargando ? "Guardando..." : "Guardar contraseña"}
        </button>
      </form>
    </AuthLayout>
  );
}
