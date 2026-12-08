import { useState } from "react";

/**
 * Validación en tiempo real de un formulario.
 *
 *  - valores:  lo que hay escrito en el formulario.
 *  - calcular(valores): devuelve TODOS los errores { campo: "mensaje" } (formato, obligatorios, repetidos...).
 *
 * Un campo muestra su error en cuanto la persona lo toca (escribe o sale de él); al intentar guardar se muestran todos.
 * El mensaje que devuelve el servidor se mantiene solo mientras el valor siga igual.
 *
 * Uso: <form onChange={alCambiar} onBlur={alCambiar}> (los campos necesitan `name`), errores[campo] para pintar,
 * y en el envío: const todos = validar(); if (Object.keys(todos).length) return;
 */
export function useErroresVivo(valores, calcular) {
  const [tocados, setTocados] = useState({});
  const [intentado, setIntentado] = useState(false);
  const [servidor, setServidor] = useState({}); // campo -> { mensaje, valor }

  const todos = calcular(valores);

  const tocar = (campo) => {
    if (!campo) return;
    setTocados((p) => (p[campo] ? p : { ...p, [campo]: true }));
  };
  const destocar = (...campos) => {
    setTocados((p) => {
      const n = { ...p };
      campos.forEach((c) => delete n[c]);
      return n;
    });
  };
  const alCambiar = (e) => tocar(e?.target?.name);

  const errores = {};
  for (const [campo, mensaje] of Object.entries(todos)) {
    if (intentado || tocados[campo]) errores[campo] = mensaje;
  }
  for (const [campo, { mensaje, valor }] of Object.entries(servidor)) {
    if (!errores[campo] && String(valores[campo] ?? "") === valor) errores[campo] = mensaje;
  }

  /** Al guardar: muestra todos los errores y devuelve el mapa completo (vacío = todo bien). */
  const validar = () => {
    setIntentado(true);
    setServidor({});
    return todos;
  };

  /** Error que respondió el servidor (por ejemplo, un repetido que apareció justo antes de guardar). */
  const errorServidor = (campo, mensaje) =>
    setServidor({ [campo]: { mensaje, valor: String(valores[campo] ?? "") } });

  return { errores, todos, tocar, destocar, alCambiar, validar, errorServidor };
}
