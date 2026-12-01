import MoneyInput from "@/shared/components/MoneyInput.jsx";
import { useEffect, useState } from "react";
import DocumentoAdjunto from "@/shared/components/DocumentoAdjunto.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { archivoElegido, EXT_PDF, ahoraLocal, fechaLocal } from "@/shared/utils/validaciones.js";
import { formatearValor } from "@/features/abonos/services/abonos.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";

/**
 * Formulario de un abono: se elige el pedido (solo salen los que todavía deben algo), y el valor llega con el saldo pendiente.
 *  pedidoInicial  id del pedido ya elegido (cuando se llega desde el pedido)
 *  onGuardar      (datos) => Promise<{ ok, error, campo }>
 */
export default function AbonoForm({ pedidoInicial = "", onGuardar, onCancelar }) {
  const { lista: pedidos, cargando } = useListaApi("/abonos/pendientes");
  const [idPedido, setIdPedido] = useState(pedidoInicial ? String(pedidoInicial) : "");
  const [fecha, setFecha] = useState(ahoraLocal());
  const [cuenta, setCuenta] = useState("");
  const [metodoPago, setMetodoPago] = useState("TRANSFERENCIA");
  const [valor, setValor] = useState("");
  const [comprobante, setComprobante] = useState(null);
  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState("");
  const [enviando, setEnviando] = useState(false);

  const pedido = pedidos.find((p) => String(p.id_pedido) === idPedido);

  // Si se llega desde un pedido, el valor se llena con su saldo apenas carga la lista.
  useEffect(() => {
    if (pedidoInicial && pedido && valor === "") setValor(String(pedido.saldo_pendiente));
  }, [pedido, pedidoInicial, valor]);

  // El error que dejó el guardado o el servidor se quita al modificar el campo; desde ahí manda la validación en vivo.
  const quitarError = (...campos) =>
    setErrores((x) => {
      if (!campos.some((c) => x[c])) return x;
      const n = { ...x };
      campos.forEach((c) => delete n[c]);
      return n;
    });

  const elegirPedido = (id) => {
    setIdPedido(id);
    const p = pedidos.find((x) => String(x.id_pedido) === id);
    setValor(p ? String(p.saldo_pendiente) : "");
    quitarError("id_pedido", "valor");
  };

  // Las mismas reglas sirven para validar en vivo (mientras se escribe) y al guardar.
  const calcularErrores = (v) => {
    const e = {};
    if (!pedido) e.id_pedido = "Selecciona el pedido";
    if (!v.fecha_abono) e.fecha_abono = "Campo obligatorio";
    else {
      const d = fechaLocal(v.fecha_abono);
      if (!d) e.fecha_abono = "Fecha no válida";
      else if (d.getTime() > Date.now() + 60000) e.fecha_abono = "La fecha del abono no puede ser futura";
    }
    if (v.metodo_pago === "TRANSFERENCIA" && !v.cuenta_bancaria) e.cuenta_bancaria = "Selecciona la cuenta bancaria";
    const decimales = String(v.valor).split(/[.,]/)[1];
    if (String(v.valor).trim() === "") e.valor = "Campo obligatorio";
    else if (!(Number(v.valor) > 0)) e.valor = "El valor debe ser mayor a 0";
    else if (decimales && decimales.length > 2) e.valor = "Máximo 2 decimales";
    else if (pedido && Number(v.valor) > pedido.saldo_pendiente + 1e-9) e.valor = `No puede superar el saldo pendiente (${formatearValor(pedido.saldo_pendiente, pedido.moneda)})`;
    if (v.metodo_pago === "TRANSFERENCIA" && !v.comprobante) e.comprobante = "Adjunta el comprobante del abono (PDF)";
    return e;
  };
  const vivo = useErroresVivo(
    { id_pedido: idPedido, fecha_abono: fecha, metodo_pago: metodoPago, cuenta_bancaria: cuenta, valor, comprobante },
    calcularErrores
  );
  const ver = { ...vivo.errores };
  Object.entries(errores).forEach(([campo, mensaje]) => {
    if (mensaje) ver[campo] = mensaje; // un valor vacío significa "sin error": deja pasar lo de la validación en vivo
  });
  // Lo que quedaría por abonar si el valor escrito es menor al saldo (es un aviso, no un error).
  const quedaPendiente =
    pedido && Number(valor) > 0 && !vivo.todos.valor ? Math.round((pedido.saldo_pendiente - Number(valor)) * 100) / 100 : 0;

  const guardar = async (ev) => {
    ev.preventDefault();
    if (enviando) return;
    setErrorServidor("");
    const e = vivo.validar();
    setErrores({});
    if (Object.keys(e).length) return;
    setEnviando(true);
    const r = await onGuardar({
      id_pedido: Number(idPedido),
      fecha_abono: fecha,
      valor: Number(valor),
      metodo_pago: metodoPago,
      cuenta_bancaria: metodoPago === "TRANSFERENCIA" ? cuenta : null,
      comprobante: metodoPago === "TRANSFERENCIA" ? comprobante : null,
    });
    setEnviando(false);
    if (r && r.ok === false) {
      if (r.campo && ["id_pedido", "fecha_abono", "valor", "cuenta_bancaria", "metodo_pago"].includes(r.campo)) setErrores((x) => ({ ...x, [r.campo]: r.error }));
      else setErrorServidor(r.error);
    }
  };

  return (
    <form className="pedido-form abono-form" onSubmit={guardar} onChange={vivo.alCambiar} onBlur={vivo.alCambiar} noValidate>
      <section className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Datos del abono</h2>
          <p>El 10 % de un pedido solo se puede abonar cuando Producción lo deja en Listo. Con el pedido Listo y pagado al 100 % ya se puede vender desde Ventas.</p>
        </div>

        <div className="form-grid">
          <div className="form-campo abono-campo-ancho">
            <label htmlFor="abono-pedido">Pedido *</label>
            <select id="abono-pedido" name="id_pedido" value={idPedido} onChange={(e) => elegirPedido(e.target.value)}>
              <option value="">{cargando ? "Cargando pedidos..." : "Seleccionar pedido"}</option>
              {pedidos.map((p) => (
                <option key={p.id_pedido} value={p.id_pedido}>
                  {p.codigo} · {p.cliente}
                </option>
              ))}
            </select>
            {ver.id_pedido && <span className="err">{ver.id_pedido}</span>}
            {!cargando && pedidos.length === 0 && <small>No hay pedidos listos con saldo pendiente: el 10 % se abona cuando Producción deja el pedido en Listo.</small>}
          </div>

          {pedido && (
            <Permiso dato="precios">
              <div className="mensaje-recordatorio-saldo abono-campo-ancho" role="note">
                Recuerda: el 10 % de {pedido.codigo} es <strong>{formatearValor(pedido.saldo_pendiente, pedido.moneda)}</strong>.
              </div>
              <div className="abono-resumen-pedido abono-campo-ancho">
                <div>
                  <span>Valor total</span>
                  <strong>{formatearValor(pedido.valor_total, pedido.moneda)}</strong>
                </div>
                <div>
                  <span>Abonado</span>
                  <strong>{formatearValor(pedido.valor_pagado, pedido.moneda)}</strong>
                </div>
                <div>
                  <span>Saldo pendiente</span>
                  <strong>{formatearValor(pedido.saldo_pendiente, pedido.moneda)}</strong>
                </div>
              </div>
            </Permiso>
          )}

          <div className="form-campo">
            <label htmlFor="abono-fecha">Fecha del abono *</label>
            <input id="abono-fecha" name="fecha_abono" type="datetime-local" max={ahoraLocal()} value={fecha} onChange={(e) => { setFecha(e.target.value); quitarError("fecha_abono"); }} />
            {ver.fecha_abono && <span className="err">{ver.fecha_abono}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="abono-metodo">Método de pago *</label>
            <select
              id="abono-metodo"
              name="metodo_pago"
              value={metodoPago}
              onChange={(e) => {
                const nuevoMetodo = e.target.value;
                setMetodoPago(nuevoMetodo);
                if (nuevoMetodo === "EFECTIVO") {
                  setCuenta("");
                  setComprobante(null);
                  setErrores((x) => ({ ...x, cuenta_bancaria: "", comprobante: "" }));
                }
              }}
            >
              <option value="TRANSFERENCIA">Transferencia</option>
              <option value="EFECTIVO">Efectivo</option>
            </select>
            {ver.metodo_pago && <span className="err">{ver.metodo_pago}</span>}
          </div>

          {metodoPago === "TRANSFERENCIA" && (
            <div className="form-campo">
              <label htmlFor="abono-cuenta">Cuenta bancaria *</label>
              <select id="abono-cuenta" name="cuenta_bancaria" value={cuenta} onChange={(e) => { setCuenta(e.target.value); quitarError("cuenta_bancaria"); }}>
                <option value="">Seleccionar cuenta</option>
                <option value="BANCOLOMBIA">Bancolombia</option>
                <option value="DAVIVIENDA">Davivienda</option>
              </select>
              {ver.cuenta_bancaria && <span className="err">{ver.cuenta_bancaria}</span>}
            </div>
          )}

          <div className="form-campo">
            <label htmlFor="abono-valor">Valor del abono{pedido ? ` (${pedido.moneda})` : ""} *</label>
            <MoneyInput currency={pedido?.moneda || "COP"} id="abono-valor" name="valor" min="0" step="0.01" placeholder={pedido ? `Saldo: ${pedido.saldo_pendiente}` : ""} value={valor} onChange={(e) => { setValor(e.target.value); quitarError("valor"); }} />
            {ver.valor && <span className="err">{ver.valor}</span>}
            {!ver.valor && quedaPendiente > 0 && <small>Después de este abono quedarían {formatearValor(quedaPendiente, pedido.moneda)} por pagar.</small>}
          </div>

          {metodoPago === "TRANSFERENCIA" && (
            <div className="abono-campo-ancho">
              <DocumentoAdjunto
                titulo="Comprobante del abono"
                descripcion="Obligatorio: comprobante de la transferencia o consignación (PDF)"
                name="comprobante_abono"
                value={comprobante}
                error={ver.comprobante}
                onChange={(e) => {
                  const { archivo, error } = archivoElegido(e, { extensiones: EXT_PDF });
                  setErrores((x) => ({ ...x, comprobante: error || "" }));
                  setComprobante(archivo);
                  vivo.tocar("comprobante");
                }}
              />
            </div>
          )}
        </div>

        {errorServidor && <div className="mensaje-error-usuario">{errorServidor}</div>}
      </section>

      <div className="form-acciones-pedido">
        <button type="button" className="btn-cancelar-pedido" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn-guardar-pedido" disabled={enviando}>
          {enviando ? "Guardando..." : "Registrar abono"}
        </button>
      </div>
    </form>
  );
}
