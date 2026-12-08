
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { menu } from "@/shared/utils/menu.js";
import { moduloDeRuta, puede } from "@/shared/services/permisos.js";
import { precargarRuta } from "@/shared/services/precarga.js";
import Icono from "@/shared/components/Iconos.jsx";
const logoDark = '/logo-dark.png';
const logoGold = '/logo-gold.png';


export default function Sidebar({ cerrado = false, onAlternar }) {
  const location = useLocation();

  const destino = (item) => item.path || "/dashboard";

  const estaActivo = (item) => {
    const path = destino(item);
    if (item.label === "Dashboard") return location.pathname === "/dashboard" || location.pathname === "/";
    return location.pathname === path || location.pathname.startsWith(path + "/");
  };

  // Solo se muestran los módulos que el rol puede ver (y las secciones que se quedan con al menos uno).
  const secciones = menu
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => {
        const { modulo } = moduloDeRuta(i.path || "/dashboard");
        // El Dashboard siempre aparece en el menú (sin permiso solo muestra la bienvenida).
        return !modulo || modulo === "dashboard" || puede(modulo, "ver");
      }),
    }))
    .filter((g) => g.items.length > 0);

  // Acordeón: solo una sección abierta a la vez. Al cambiar de pantalla se abre la sección del módulo activo
  // (y en el Dashboard se cierran todas).
  const seccionActiva = secciones.find((g) => !g.directo && g.items.some(estaActivo))?.seccion ?? null;
  const [abierta, setAbierta] = useState(seccionActiva);
  useEffect(() => {
    setAbierta(seccionActiva);
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Menú recogido: nombre del módulo sobre el que está el cursor (o el foco), junto con su posición en pantalla.
  const [tip, setTip] = useState(null);
  const mostrarTip = (e, texto) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ texto, top: r.top + r.height / 2, left: r.right + 10 });
  };
  const ocultarTip = () => setTip(null);
  useEffect(() => {
    setTip(null);
  }, [cerrado, location.pathname]);

  const enlace = (i) => (
    <Link
      to={destino(i)}
      key={i.label}
      onMouseEnter={() => precargarRuta(destino(i))}
      onFocus={() => precargarRuta(destino(i))}
      className={`nv${estaActivo(i) ? " on" : ""}`}
    >
      <Icono nombre={i.label} size={17} className="nv-ico" />
      <span>{i.label}</span>
    </Link>
  );

  return (
    <aside className="side">
      {/* Solo pantalla ancha: cierra el menú (queda esta esquina con las tres líneas) y lo vuelve a abrir. */}
      <button
        type="button"
        className="side-toggle"
        onClick={onAlternar}
        aria-label={cerrado ? "Abrir menú" : "Cerrar menú"}
        title={cerrado ? "Abrir menú" : "Cerrar menú"}
        aria-expanded={!cerrado}
      >
        <Icono nombre="menu" size={20} />
      </button>

      {/* Menú recogido: solo los iconos de todos los módulos; el nombre sale al pasar el cursor. */}
      <nav className="side-iconos" aria-label="Módulos">
        {secciones.map((g, n) => (
          <div className="side-iconos-grupo" key={g.seccion}>
            {n > 0 && <span className="side-iconos-sep" aria-hidden="true" />}
            {g.items.map((i) => (
              <Link
                to={destino(i)}
                key={i.label}
                className={`si${estaActivo(i) ? " on" : ""}`}
                aria-label={i.label}
                aria-current={estaActivo(i) ? "page" : undefined}
                onMouseEnter={(e) => {
                  precargarRuta(destino(i));
                  mostrarTip(e, i.label);
                }}
                onFocus={(e) => {
                  precargarRuta(destino(i));
                  mostrarTip(e, i.label);
                }}
                onMouseLeave={ocultarTip}
                onBlur={ocultarTip}
                onClick={ocultarTip}
              >
                <Icono nombre={i.label} size={19} />
              </Link>
            ))}
          </div>
        ))}
      </nav>
      {cerrado && tip && (
        <div className="side-tip" role="tooltip" style={{ top: tip.top, left: tip.left }}>
          {tip.texto}
        </div>
      )}

      <img className="lgl" src={logoDark} alt="Gold Metals App" />
      <img className="lgd" src={logoGold} alt="Gold Metals App" />

      {secciones.map((g) => {
        // El Dashboard va suelto, pero con el mismo diseño de los títulos de las demás secciones (sin flecha).
        if (g.directo) {
          return g.items.map((i) => (
            <Link
              to={destino(i)}
              key={i.label}
              className={`menu-cab menu-cab-enlace${estaActivo(i) ? " on" : ""}`}
              aria-current={estaActivo(i) ? "page" : undefined}
            >
              <span>
                <Icono nombre={i.label} size={17} className="menu-cab-ico" />
                {i.label}
              </span>
            </Link>
          ));
        }

        const idLista = `menu-${g.seccion}`;
        const estaAbierta = abierta === g.seccion;
        return (
          <div
            key={g.seccion}
            className={`menu-grupo${estaAbierta ? " abierto" : ""}${seccionActiva === g.seccion ? " con-activo" : ""}`}
          >
            <button
              type="button"
              className="menu-cab"
              aria-expanded={estaAbierta}
              aria-controls={idLista}
              onClick={() => setAbierta(estaAbierta ? null : g.seccion)}
            >
              <span>
                <Icono nombre={`sec:${g.seccion}`} size={17} className="menu-cab-ico" />
                {g.seccion}
              </span>
              <svg className="menu-flecha" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className="menu-lista" id={idLista}>
              <div className="menu-lista-in">{g.items.map(enlace)}</div>
            </div>
          </div>
        );
      })}
    </aside>
  );
}
