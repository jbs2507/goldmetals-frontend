import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { validarFormulario } from "@/shared/utils/validaciones.js";
import { consultarDisponibilidad } from "@/shared/services/disponibilidad.js";

const ESPERA_MS = 450; // se espera a que la persona deje de escribir antes de preguntar al servidor

/**
 * Validación en tiempo real de un formulario: cada campo se revisa mientras se escribe (o al salir de él) y, si hay
 * una ruta, también se pregunta al servidor si el dato ya existe (documento, correo, nombre...).
 *
 *  valores        los datos del formulario (objeto)
 *  reglas         reglas de validarFormulario (las mismas que se usan al guardar)
 *  extra          (valores) => ({ campo: mensaje })  validaciones propias que no caben en las reglas (formato del documento...)
 *  ruta           ej. "/empleados": consulta GET <ruta>/disponibilidad (opcional)
 *  parametros     (locales, valores) => datos que se mandan al servidor, ej. { tipo_documento, numero_documento, excluir };
 *                 devuelve null si todavía no hay nada que preguntar (lo escrito aún no es válido, está vacío, no cambió...)
 *
 * Devuelve:
 *  vivos     errores a mostrar AHORA (solo de campos que la persona ya tocó)
 *  remotos   errores que dio el servidor para lo que está escrito (sirven para bloquear el guardado)
 *  tocar(n)  marca un campo como tocado (llamar al cambiar y al salir del campo)
 *  tocarTodos()  marca todos (al intentar guardar)
 *  verificando   true mientras espera la respuesta del servidor
 */
export function useValidacionEnVivo({ valores, reglas, extra, ruta, parametros }) {
  const [tocados, setTocados] = useState({});
  const [respuesta, setRespuesta] = useState({ firma: "", errores: {} });
  const [verificando, setVerificando] = useState(false);

  const tocar = useCallback((nombre) => {
    if (!nombre) return;
    setTocados((t) => (t[nombre] ? t : { ...t, [nombre]: true }));
  }, []);

  const tocarTodos = useCallback(() => {
    setTocados(Object.fromEntries(Object.keys(reglas).map((k) => [k, true])));
  }, [reglas]);

  const locales = useMemo(
    () => ({ ...validarFormulario(valores, reglas), ...(extra ? extra(valores) : {}) }),
    [valores, reglas, extra]
  );

  const params = ruta && parametros ? parametros(locales, valores) : null;
  const consultable = Boolean(params);
  const firma = consultable ? JSON.stringify(params) : "";
  const firmaRef = useRef(firma);
  firmaRef.current = firma;

  useEffect(() => {
    if (!consultable) {
      setVerificando(false);
      return undefined;
    }
    let vigente = true;
    setVerificando(true);
    const reloj = setTimeout(async () => {
      const errores = await consultarDisponibilidad(ruta, params);
      if (!vigente || firmaRef.current !== firma) return; // la persona siguió escribiendo: esta respuesta ya no sirve
      setRespuesta({ firma, errores });
      setVerificando(false);
    }, ESPERA_MS);
    return () => {
      vigente = false;
      clearTimeout(reloj);
    };
    // params se resume en firma
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consultable, firma, ruta]);

  // Solo valen las respuestas que corresponden a lo que está escrito ahora.
  const remotos = consultable && respuesta.firma === firma ? respuesta.errores : {};

  const vivos = useMemo(() => {
    const todos = { ...remotos, ...locales }; // el error de formato manda sobre el del servidor
    return Object.fromEntries(Object.entries(todos).filter(([campo]) => tocados[campo]));
  }, [locales, remotos, tocados]);

  return { vivos, remotos, locales, tocar, tocarTodos, verificando };
}
