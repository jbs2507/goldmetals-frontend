import { useEffect, useRef } from "react";

// Desafío de seguridad de Cloudflare Turnstile. Solo aparece si en el .env de la web existe VITE_TURNSTILE_SITE_KEY
// (y en el backend TURNSTILE_SECRET). Sin esa llave no dibuja nada y todo funciona como antes.
export const CAPTCHA_ACTIVO = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY);

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let cargando = null;
const cargarScript = () => {
  if (window.turnstile) return Promise.resolve();
  if (!cargando) {
    cargando = new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = SCRIPT;
      s.async = true;
      s.onload = ok;
      s.onerror = () => { cargando = null; mal(new Error("No cargó el desafío de seguridad")); };
      document.head.appendChild(s);
    });
  }
  return cargando;
};

/**
 * onToken(token) cuando la persona supera el desafío (o null si vence o falla).
 * resetKey: cambia este valor (por ejemplo un contador) para pedir un desafío nuevo tras un intento (cada uno sirve una sola vez).
 */
export default function Captcha({ onToken, resetKey = 0 }) {
  const caja = useRef(null);
  const id = useRef(null);

  useEffect(() => {
    if (!CAPTCHA_ACTIVO) return undefined;
    let vivo = true;
    cargarScript()
      .then(() => {
        if (!vivo || !caja.current || !window.turnstile) return;
        id.current = window.turnstile.render(caja.current, {
          sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
          callback: (t) => onToken(t),
          "expired-callback": () => onToken(null),
          "error-callback": () => onToken(null),
        });
      })
      .catch(() => onToken(null));
    return () => {
      vivo = false;
      if (id.current !== null && window.turnstile) window.turnstile.remove(id.current);
      id.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (id.current !== null && window.turnstile && resetKey) {
      onToken(null);
      window.turnstile.reset(id.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  if (!CAPTCHA_ACTIVO) return null;
  return <div ref={caja} style={{ margin: "4px 0 10px" }} />;
}
