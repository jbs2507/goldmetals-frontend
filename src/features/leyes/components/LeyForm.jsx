import { useState } from "react";
import { validarFormulario } from "@/shared/utils/validaciones.js";
import { textoRepetidoEnLista } from "@/shared/utils/duplicados.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import MoneyInput from "@/shared/components/MoneyInput.jsx";
import { precioMercadoDeLey } from "@/features/leyes/services/leyes.js";
import { formatoValorCompra } from "@/features/compras/services/compras.js";

const REGLAS = {
  nombre: { requerido: true, longitudMin: 2, longitudMax: 50 },
  precio_unitario: { requerido: true, tipo: "number", decimales: 6 },
};

const limpiarEspacios = (v) => v.replace(/^\s+/, "").replace(/\s{2,}/g, " ");

/**
 * Formulario de una ley del oro (registrar o editar).
 *  ley       la ley a editar (o nada para registrar)
 *  leyes     todas las leyes (para avisar en vivo si el nombre ya existe)
 *  mercado   precio del oro de hoy ({ precio_24k_gramo }) o null: permite usar el precio del mercado de esa ley
 *  onGuardar (datos) => Promise<{ ok, error, campo, estado }>
 */
export default function LeyForm({ ley = null, leyes = [], mercado = null, onGuardar, onCancelar }) {
  const [formulario, setFormulario] = useState({
    nombre: ley?.nombre || "",
    precio_unitario: ley?.precio_unitario ?? "",
    estado: ley?.estado || "ACTIVO",
  });
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");

  const calcularErrores = (v) => {
    const e = validarFormulario(v, REGLAS);
    if (!e.nombre) {
      if (!/[\p{L}\d]/u.test(v.nombre)) e.nombre = "El nombre debe tener al menos una letra o un número";
      else if (textoRepetidoEnLista(leyes, { campo: "nombre", valor: v.nombre, campoId: "id_ley", idActual: ley?.id_ley })) {
        e.nombre = "Ya existe una ley con ese nombre";
      }
    }
    if (!e.precio_unitario && !(Number(v.precio_unitario) > 0)) e.precio_unitario = "El precio debe ser mayor a 0";
    return e;
  };
  const { errores, alCambiar, validar, errorServidor } = useErroresVivo(formulario, calcularErrores);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setErrorGeneral("");
    setFormulario((prev) => ({ ...prev, [name]: name === "nombre" ? limpiarEspacios(value) : value }));
  };

  // Precio que le toca a esta ley según el oro de hoy (si el nombre dice los quilates y el mercado está disponible).
  const precioMercado = mercado ? precioMercadoDeLey(formulario.nombre, mercado.precio_24k_gramo) : null;
  const usarPrecioMercado = () => {
    setErrorGeneral("");
    setFormulario((prev) => ({ ...prev, precio_unitario: String(precioMercado) }));
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;
    if (Object.keys(validar()).length > 0) return;

    setEnviando(true);
    const r = await onGuardar({
      nombre: formulario.nombre.trim(),
      precio_unitario: formulario.precio_unitario,
      ...(ley ? { estado: formulario.estado } : {}),
    });
    setEnviando(false);
    if (r && r.ok === false) {
      const campo = r.campo && r.campo in formulario ? r.campo : r.estado === 409 ? "nombre" : "";
      if (campo) errorServidor(campo, r.error);
      else setErrorGeneral(r.error);
    }
  };

  return (
    <form className="usuario-form" onSubmit={manejarSubmit} onChange={alCambiar} onBlur={alCambiar} noValidate>
      <section className="form-seccion">
        <div className="form-grid">
          <div className="form-campo">
            <label htmlFor="ley-nombre">Ley *</label>
            <input
              id="ley-nombre"
              name="nombre"
              type="text"
              placeholder="Ej. 24k"
              value={formulario.nombre}
              onChange={manejarCambio}
              maxLength={50}
              autoFocus
            />
            {errores.nombre && <span className="err">{errores.nombre}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="ley-precio">Precio unitario (COP por gramo) *</label>
            <MoneyInput
              id="ley-precio"
              name="precio_unitario"
              currency="COP"
              placeholder="Ingrese el precio unitario"
              value={formulario.precio_unitario}
              onChange={manejarCambio}
            />
            {errores.precio_unitario && <span className="err">{errores.precio_unitario}</span>}
            {precioMercado !== null && Number(formulario.precio_unitario) !== precioMercado && (
              <small>
                Precio del mercado hoy: {formatoValorCompra(precioMercado, "COP")} / g.{" "}
                <button type="button" className="btn-link" onClick={usarPrecioMercado}>
                  Usar este precio
                </button>
              </small>
            )}
          </div>

          {ley && (
            <div className="form-campo">
              <label htmlFor="ley-estado">Estado</label>
              <select id="ley-estado" name="estado" value={formulario.estado} onChange={manejarCambio}>
                <option value="ACTIVO">Activo</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
            </div>
          )}
        </div>

        {ley && formulario.estado === "INACTIVO" && (
          <p className="nota-insumo-automatico">Una ley inactiva deja de salir en el detalle de las compras nuevas.</p>
        )}
        {errorGeneral && <div className="mensaje-error-usuario">{errorGeneral}</div>}
      </section>

      <div className="form-acciones-usuario">
        <button type="button" className="btn-cancelar-usuario" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn-guardar-usuario" disabled={enviando}>
          {enviando ? "Guardando..." : ley ? "Guardar cambios" : "Registrar ley"}
        </button>
      </div>
    </form>
  );
}
