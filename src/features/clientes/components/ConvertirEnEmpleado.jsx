import { useState } from "react";
import { BotonIcono } from "@/shared/components/Tabla.jsx";
import { VentanaAcceso } from "@/shared/components/DarAccesoEmpleado.jsx";

/**
 * Botón «Convertir en empleado» de un cliente (persona natural). Abre la ventana donde se elige el cargo (Contador, Abogado o
 * Subadministrador), se confirma el correo y se define la contraseña. onConfirmar(datos) devuelve { ok, error, campo }.
 * La ventana solo existe mientras está abierta.
 */
export default function ConvertirEnEmpleado({ cliente, onConfirmar }) {
  const [abierto, setAbierto] = useState(false);
  // La ventana espera un «empleado»: se le pasan los datos del cliente con los mismos nombres.
  const persona = { id_empleado: null, nombre_completo: cliente.nombre, cargo: "", correo: cliente.correo || "" };
  return (
    <>
      <BotonIcono icono="usuarioMas" titulo="Convertir en empleado con acceso al sistema" tono="dorado" onClick={() => setAbierto(true)} />
      {abierto && <VentanaAcceso cliente empleado={persona} onConfirmar={onConfirmar} onCerrar={() => setAbierto(false)} />}
    </>
  );
}
