import { useEffect, useState } from "react";
import {
  estadoDosPasos,
  iniciarDosPasos,
  activarDosPasos,
  desactivarDosPasos,
  cerrarTodasMisSesiones,
} from "@/features/perfil/services/perfil.js";

// "Seguridad de la cuenta" en Mi perfil: verificación en dos pasos (opcional) y cerrar todas las sesiones.
export default function SeguridadCuenta() {
  const [estado, setEstado] = useState(null); // { activo, codigos_respaldo_restantes }
  const [fase, setFase] = useState("reposo"); // reposo | clave | codigo | respaldo | desactivar
  const [contrasena, setContrasena] = useState("");
  const [codigo, setCodigo] = useState("");
  const [config, setConfig] = useState(null); // { secreto, uri }
  const [respaldo, setRespaldo] = useState([]);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vivo = true;
    estadoDosPasos().then((r) => vivo && r.ok && setEstado(r.datos));
    return () => { vivo = false; };
  }, []);

  const volver = () => {
    setFase("reposo");
    setContrasena("");
    setCodigo("");
    setConfig(null);
    setError("");
  };

  async function correr(accion) {
    setError("");
    setExito("");
    setOcupado(true);
    const r = await accion();
    setOcupado(false);
    if (!r.ok) setError(r.error);
    return r;
  }

  const empezar = async (e) => {
    e.preventDefault();
    const r = await correr(() => iniciarDosPasos(contrasena));
    if (r.ok) { setConfig(r.datos); setContrasena(""); setFase("codigo"); }
  };

  const confirmar = async (e) => {
    e.preventDefault();
    const r = await correr(() => activarDosPasos(codigo));
    if (r.ok) {
      setRespaldo(r.datos.codigos_respaldo);
      setEstado({ activo: true, codigos_respaldo_restantes: r.datos.codigos_respaldo.length });
      setCodigo("");
      setConfig(null);
      setFase("respaldo");
    }
  };

  const apagar = async (e) => {
    e.preventDefault();
    const r = await correr(() => desactivarDosPasos(contrasena, codigo));
    if (r.ok) {
      setEstado({ activo: false, codigos_respaldo_restantes: 0 });
      volver();
      setExito("Verificación en dos pasos desactivada.");
    }
  };

  const cerrarSesiones = async () => {
    if (!window.confirm("Se cerrarán tus sesiones en todos los demás dispositivos. Esta seguirá abierta. ¿Continuar?")) return;
    const r = await correr(cerrarTodasMisSesiones);
    if (r.ok) setExito("Cerramos tus sesiones en los demás dispositivos.");
  };

  return (
    <section className="form-seccion">
      <div className="form-seccion-titulo">
        <h2>Seguridad de la cuenta</h2>
        <p>Protege tu acceso con un segundo paso y revisa tus sesiones abiertas</p>
      </div>

      {error && <div className="mensaje-error-usuario">{error}</div>}
      {exito && <div className="ok-msg">{exito}</div>}

      <h3 className="perfil-subtitulo">Verificación en dos pasos</h3>

      {fase === "reposo" && (
        <>
          <p className="perfil-vacio">
            {estado === null
              ? "Cargando..."
              : estado.activo
              ? `Activada. Te quedan ${estado.codigos_respaldo_restantes} códigos de respaldo.`
              : "Desactivada. Al activarla, además de tu contraseña se pedirá un código de 6 dígitos de una app como Google Authenticator."}
          </p>
          {estado && (
            <div className="form-acciones-usuario">
              <button type="button" className="btn-guardar-usuario" onClick={() => { setError(""); setExito(""); setFase(estado.activo ? "desactivar" : "clave"); }}>
                {estado.activo ? "Desactivar" : "Activar"}
              </button>
            </div>
          )}
        </>
      )}

      {fase === "clave" && (
        <form onSubmit={empezar} noValidate>
          <p className="perfil-vacio">Para empezar, confirma tu contraseña actual.</p>
          <div className="fi">
            <label>Contraseña</label>
            <input type="password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} autoComplete="current-password" autoFocus />
          </div>
          <div className="form-acciones-usuario">
            <button type="button" className="btn-cancelar-usuario" onClick={volver}>Cancelar</button>
            <button type="submit" className="btn-guardar-usuario" disabled={ocupado || !contrasena}>Continuar</button>
          </div>
        </form>
      )}

      {fase === "codigo" && config && (
        <form onSubmit={confirmar} noValidate>
          <p className="perfil-vacio">
            1) En tu app autenticadora elige «Agregar cuenta» → «Ingresar una clave de configuración» y escribe esta clave (cuenta: {" "}
            <strong>GoldMetals</strong>, tipo: basada en tiempo):
          </p>
          <p style={{ fontFamily: "monospace", fontSize: "1.15rem", letterSpacing: "0.08em", wordBreak: "break-all", userSelect: "all" }}>
            <strong>{config.secreto.replace(/(.{4})/g, "$1 ").trim()}</strong>
          </p>
          <p className="perfil-vacio">2) Escribe aquí el código de 6 dígitos que muestra la app para terminar:</p>
          <div className="fi">
            <label>Código</label>
            <input type="text" inputMode="numeric" placeholder="123456" value={codigo} onChange={(e) => setCodigo(e.target.value)} autoComplete="one-time-code" autoFocus />
          </div>
          <div className="form-acciones-usuario">
            <button type="button" className="btn-cancelar-usuario" onClick={volver}>Cancelar</button>
            <button type="submit" className="btn-guardar-usuario" disabled={ocupado || !codigo.trim()}>Activar</button>
          </div>
        </form>
      )}

      {fase === "respaldo" && (
        <>
          <div className="ok-msg">Verificación en dos pasos activada.</div>
          <p className="perfil-vacio">
            Guarda estos códigos de respaldo en un lugar seguro. Cada uno sirve <strong>una sola vez</strong> si pierdes tu teléfono. No se vuelven a mostrar.
          </p>
          <div className="perfil-etiquetas">
            {respaldo.map((c) => (
              <span key={c} className="perfil-chip" style={{ fontFamily: "monospace", userSelect: "all" }}>{c}</span>
            ))}
          </div>
          <div className="form-acciones-usuario">
            <button type="button" className="btn-guardar-usuario" onClick={() => { setRespaldo([]); volver(); }}>Ya los guardé</button>
          </div>
        </>
      )}

      {fase === "desactivar" && (
        <form onSubmit={apagar} noValidate>
          <p className="perfil-vacio">Confirma tu contraseña y escribe un código de tu app (o uno de respaldo).</p>
          <div className="fi">
            <label>Contraseña</label>
            <input type="password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} autoComplete="current-password" autoFocus />
          </div>
          <div className="fi">
            <label>Código</label>
            <input type="text" value={codigo} onChange={(e) => setCodigo(e.target.value)} autoComplete="one-time-code" />
          </div>
          <div className="form-acciones-usuario">
            <button type="button" className="btn-cancelar-usuario" onClick={volver}>Cancelar</button>
            <button type="submit" className="btn-guardar-usuario" disabled={ocupado || !contrasena || !codigo.trim()}>Desactivar</button>
          </div>
        </form>
      )}

      <h3 className="perfil-subtitulo">Sesiones abiertas</h3>
      <p className="perfil-vacio">Si sospechas que alguien más entró a tu cuenta, o dejaste tu sesión abierta en otro equipo, ciérralas todas.</p>
      <div className="form-acciones-usuario">
        <button type="button" className="btn-cancelar-usuario" onClick={cerrarSesiones} disabled={ocupado}>
          Cerrar mis otras sesiones
        </button>
      </div>
    </section>
  );
}
