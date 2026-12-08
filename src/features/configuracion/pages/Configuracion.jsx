import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/shared/hooks/useAuth.js";
import { cambiarMiContrasena } from "@/features/perfil/services/perfil.js";
import { validarContrasenaNueva } from "@/shared/utils/validaciones.js";

const VACIO = { actual: "", nueva: "", confirmar: "" };

export default function Configuracion({ theme, onToggleTheme }) {
  const navigate = useNavigate();
  const { cerrarSesion } = useAuth();

  const [claves, setClaves] = useState(VACIO);
  const [ver, setVer] = useState(false);
  const [errores, setErrores] = useState({});
  const [exito, setExito] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo) => (e) => {
    setClaves((c) => ({ ...c, [campo]: e.target.value }));
    setExito("");
  };

  // Solo cambia si el tema elegido es distinto del actual.
  const elegirTema = (tema) => {
    if (tema !== theme) onToggleTheme();
  };

  const guardar = async (e) => {
    e.preventDefault();
    setExito("");

    const nuevos = {};
    if (!claves.actual) nuevos.actual = "Escribe tu contraseña actual";
    const msgNueva = validarContrasenaNueva(claves.nueva);
    if (msgNueva) nuevos.nueva = msgNueva;
    else if (claves.nueva === claves.actual) nuevos.nueva = "La contraseña nueva debe ser diferente a la actual";
    if (!claves.confirmar) nuevos.confirmar = "Confirma la contraseña nueva";
    else if (claves.confirmar !== claves.nueva) nuevos.confirmar = "Las contraseñas no coinciden";
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;

    setGuardando(true);
    const r = await cambiarMiContrasena(claves.actual, claves.nueva);
    setGuardando(false);

    if (!r.ok) {
      // El backend indica en qué campo está el error (por ejemplo, la contraseña actual incorrecta).
      const campo = r.campo === "contrasena_actual" ? "actual" : r.campo === "contrasena_nueva" ? "nueva" : "general";
      setErrores({ [campo]: r.error });
      return;
    }
    setErrores({});
    setClaves(VACIO);
    setExito("Tu contraseña se actualizó y cerramos tus sesiones en otros dispositivos.");
  };

  const salir = () => {
    cerrarSesion();
    navigate("/ingresar", { replace: true });
  };

  return (
    <div className="usuarios-page perfil-page">
      <div className="usuarios-header">
        <div>
          <h1>Configuración</h1>
          <p>Apariencia, seguridad y sesión</p>
        </div>
        <button type="button" className="btn-volver-usuario" onClick={() => navigate("/dashboard")}>
          Volver
        </button>
      </div>

      <div className="usuario-form">
        {/* APARIENCIA */}
        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>Apariencia</h2>
            <p>Elige cómo quieres ver el sistema. Se guarda en este navegador.</p>
          </div>

          <div className="tema-opciones" role="radiogroup" aria-label="Tema">
            <button
              type="button"
              role="radio"
              aria-checked={theme === "light"}
              className={`tema-opcion${theme === "light" ? " activa" : ""}`}
              onClick={() => elegirTema("light")}
            >
              <span className="tema-muestra tema-muestra-claro" aria-hidden="true" />
              <strong>Modo claro</strong>
              <small>Fondo claro con detalles en dorado</small>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={theme === "dark"}
              className={`tema-opcion${theme === "dark" ? " activa" : ""}`}
              onClick={() => elegirTema("dark")}
            >
              <span className="tema-muestra tema-muestra-oscuro" aria-hidden="true" />
              <strong>Modo oscuro</strong>
              <small>Fondo oscuro, más cómodo de noche</small>
            </button>
          </div>
        </section>

        {/* SEGURIDAD */}
        <form onSubmit={guardar} noValidate>
          <section className="form-seccion">
            <div className="form-seccion-titulo">
              <h2>Cambiar contraseña</h2>
              <p>Mínimo 8 caracteres, con letras y números. Al cambiarla se cierran tus sesiones en otros dispositivos.</p>
            </div>

            <div className="form-grid">
              <div className="form-campo">
                <label htmlFor="clave-actual">Contraseña actual</label>
                <input
                  id="clave-actual"
                  type={ver ? "text" : "password"}
                  value={claves.actual}
                  onChange={cambiar("actual")}
                  autoComplete="current-password"
                />
                {errores.actual && <span className="err">{errores.actual}</span>}
              </div>

              <div className="form-campo" />

              <div className="form-campo">
                <label htmlFor="clave-nueva">Contraseña nueva</label>
                <input
                  id="clave-nueva"
                  type={ver ? "text" : "password"}
                  value={claves.nueva}
                  onChange={cambiar("nueva")}
                  autoComplete="new-password"
                />
                {errores.nueva && <span className="err">{errores.nueva}</span>}
              </div>

              <div className="form-campo">
                <label htmlFor="clave-confirmar">Confirma la contraseña nueva</label>
                <input
                  id="clave-confirmar"
                  type={ver ? "text" : "password"}
                  value={claves.confirmar}
                  onChange={cambiar("confirmar")}
                  autoComplete="new-password"
                />
                {errores.confirmar && <span className="err">{errores.confirmar}</span>}
              </div>
            </div>

            <label className="perfil-ver">
              <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} />
              Mostrar contraseñas
            </label>

            {errores.general && <div className="mensaje-error-usuario">{errores.general}</div>}
            {exito && <div className="ok-msg">{exito}</div>}

            <div className="form-acciones-usuario">
              <button type="submit" className="btn-guardar-usuario" disabled={guardando}>
                {guardando ? "Guardando..." : "Actualizar contraseña"}
              </button>
            </div>
          </section>
        </form>

        {/* SESIÓN */}
        <section className="form-seccion">
          <div className="form-seccion-titulo">
            <h2>Sesión</h2>
            <p>Cierra tu sesión en este dispositivo.</p>
          </div>
          <div className="form-acciones-usuario">
            <button type="button" className="btn-cancelar-usuario perfil-salir" onClick={salir}>
              Cerrar sesión
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
