import MoneyInput from "@/shared/components/MoneyInput.jsx";
import { useEffect, useState } from "react";
import SelectorBuscable from "@/shared/components/SelectorBuscable.jsx";
import { createPortal } from "react-dom";
import { archivoElegido, EXT_PDF, ahoraLocal, fechaLocal, maxFechaHora, validarCampo } from "@/shared/utils/validaciones.js";
import { usePreciosDia } from "@/features/pedidos/hooks/usePreciosDia.js";
import { precioOroPorGramo } from "@/shared/services/precios.js";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { crearAcopio, crearMina } from "@/shared/services/inventario.js";

// El pago inicial siempre es del 90 % del valor del pedido.
const PORCENTAJE_PAGO_INICIAL = 0.9;
const calcularTotalDetalle = (cantidad, precio) => {
  const c = Number(cantidad);
  const p = Number(precio);
  return precio !== "" && c > 0 && p >= 0 ? c * p : "";
};

const calcularFechaEntrega = (fechaInicio) => {
  if (!fechaInicio) return "";
  const fecha = new Date(fechaInicio);
  if (Number.isNaN(fecha.getTime())) return "";
  const dia = fecha.getDate();
  fecha.setMonth(fecha.getMonth() + 1);
  // Si el mes siguiente no tiene el mismo día, usar el último día de ese mes.
  if (fecha.getDate() !== dia) fecha.setDate(0);
  const pad = (n) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}T${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`;
};

export default function PedidoForm({
  modo = "registrar",
  datosIniciales = {},
  onGuardar,
  onCancelar,
}) {
  // Clientes registrados en el módulo de clientes (solo activos).
  const { lista: todosLosClientes } = useListaApi("/clientes");
  const clientes = todosLosClientes.filter(
    (c) => c.estado === "ACTIVO" || c.id_cliente === datosIniciales.id_cliente
  );

  const [cliente, setCliente] = useState(
    datosIniciales.id_cliente || ""
  );

  const [acopio, setAcopio] = useState(datosIniciales.acopio || "");
  const [mina, setMina] = useState(datosIniciales.mina || "");

  // Mina y acopio: primero se elige la mina y el acopio sale solo de esa mina (vienen de la base de datos).
  // Ambas listas terminan con la opción de agregar una nueva.
  const AGREGAR = "__AGREGAR__";
  const [agregandoOrigen, setAgregandoOrigen] = useState(null); // "mina" | "acopio" | null
  const [nombreOrigen, setNombreOrigen] = useState("");
  const [errorOrigen, setErrorOrigen] = useState("");
  const { lista: minasApi, recargar: recargarMinas } = useListaApi("/catalogos/minas");
  const { lista: insumos } = useListaApi("/catalogos/insumos");
  // Ingresos de insumo disponibles (ORO-001, POL-001...): se elige el ingreso por su código y trae su cantidad registrada.
  const { lista: ingresos } = useListaApi("/catalogos/ingresos-insumo");
  const minaElegida = minasApi.find((m) => m.nombre === mina);
  const minas = minasApi.filter((m) => m.estado === "ACTIVO" || m.nombre === mina).map((m) => m.nombre);
  const acopios = minaElegida ? minaElegida.acopios.filter((a) => a.estado === "ACTIVO" || a.nombre === acopio).map((a) => a.nombre) : [];
  const idAcopio = minaElegida?.acopios.find((a) => a.nombre === acopio)?.id_acopio ?? null;

  // El insumo de la línea es oro si así está en el catálogo (el oro va en gramos y su precio sale del precio del día).
  const esOro = (detalle) =>
    insumos.find((i) => String(i.id_insumo) === String(detalle.id_insumo))?.tipo_insumo === "ORO";
  const unidadDe = (detalle) =>
    ingresos.find((g) => String(g.id_movimiento) === String(detalle.id_movimiento))?.unidad_medida ||
    insumos.find((i) => String(i.id_insumo) === String(detalle.id_insumo))?.unidad_medida ||
    "";

  // Material de la línea: oro en lingote o arenas polimetálicas. Cada uno muestra su propio formulario.
  const MATERIALES = [
    { valor: "ORO", etiqueta: "Oro en lingote" },
    { valor: "POLIMETALICO", etiqueta: "Arenas polimetálicas" },
  ];
  const materialDe = (detalle) =>
    detalle.material ||
    insumos.find((i) => String(i.id_insumo) === String(detalle.id_insumo))?.tipo_insumo ||
    "";
  const insumosDe = (material) => insumos.filter((i) => i.tipo_insumo === material);
  // Ingresos del material que se pueden elegir: los que no están ya en otra línea de este pedido (salvo la propia).
  const ingresosDe = (material, indexActual) =>
    ingresos.filter(
      (g) =>
        g.tipo_insumo === material &&
        !detalles.some((d, i) => i !== indexActual && String(d.id_movimiento) === String(g.id_movimiento))
    );
  const ingresoDe = (detalle) => ingresos.find((g) => String(g.id_movimiento) === String(detalle.id_movimiento));
  const formatoCantidad = (n) => Number(n).toLocaleString("es-CO", { maximumFractionDigits: 6 });

  const abrirOrigen = (tipo) => {
    setAgregandoOrigen(tipo);
    setNombreOrigen("");
    setErrorOrigen("");
  };
  const cerrarOrigen = () => {
    setAgregandoOrigen(null);
    setNombreOrigen("");
    setErrorOrigen("");
  };
  const cambiarMina = (valor) => {
    if (valor === AGREGAR) {
      abrirOrigen("mina");
      return;
    }
    setMina(valor);
    // El acopio solo vale si pertenece a la mina elegida.
    const delaMina = minasApi.find((m) => m.nombre === valor)?.acopios || [];
    if (!valor || !delaMina.some((a) => a.nombre === acopio)) setAcopio("");
  };
  const cambiarAcopio = (valor) => {
    if (valor === AGREGAR) {
      abrirOrigen("acopio");
      return;
    }
    setAcopio(valor);
  };
  // La mina o el acopio nuevo se guarda en la base de datos y queda elegido.
  const confirmarOrigen = async () => {
    const r =
      agregandoOrigen === "mina"
        ? await crearMina({ nombre: nombreOrigen })
        : await crearAcopio({ id_mina: minaElegida?.id_mina, nombre: nombreOrigen });
    if (!r.ok) {
      setErrorOrigen(r.error);
      return;
    }
    await recargarMinas();
    if (agregandoOrigen === "mina") {
      setMina(r.datos.nombre);
      setAcopio("");
    } else {
      setAcopio(r.datos.nombre);
    }
    cerrarOrigen();
  };


  const [fechaPedido, setFechaPedido] = useState(
    datosIniciales.fecha_pedido || ""
  );

  const fechaEntrega = calcularFechaEntrega(fechaPedido);

  const [estado, setEstado] = useState(
    datosIniciales.estado || "ABIERTO"
  );

  const [moneda, setMoneda] = useState(
    datosIniciales.moneda || "COP"
  );

  const [tasaCambio, setTasaCambio] = useState(
    datosIniciales.tasa_cambio || ""
  );

  const [detalles, setDetalles] = useState(
    datosIniciales.detalles || [
      {
        material: "",
        detalle_producto: "",
        id_insumo: "",
        id_movimiento: "",
        cantidad: "",
        precio_unitario: "",
        valor_total: "",
      },
    ]
  );

  const [pagos, setPagos] = useState(
    datosIniciales.pagos || [
      {
        fecha_pago: "",
        metodo_pago: "TRANSFERENCIA",
        cuenta_bancaria: "",
        comprobante: null,
      },
    ]
  );

  // Valores del pedido: todo se calcula a partir del detalle.
  // Pago inicial = 90 % del total; el 10 % restante se paga al entregar y se registra como venta.
  const redondear = (n) =>
    moneda === "USD" ? Math.round(n * 100) / 100 : Math.round(n);
  // El valor total se puede digitar; si no se digita, se sugiere la suma del detalle.
  const [valorTotalManual, setValorTotalManual] = useState(
    datosIniciales.valor_total ?? ""
  );
  const sumaDetalles = redondear(
    detalles.reduce((acc, d) => acc + (Number(d.valor_total) || 0), 0)
  );
  const valorTotal =
    valorTotalManual !== "" ? Number(valorTotalManual) || 0 : sumaDetalles;

  // Cada vez que cambia el detalle (ej. gramos de oro × precio del gramo), el valor total
  // del pedido se actualiza solo. Sigue siendo editable si hace falta ajustarlo.
  useEffect(() => {
    if (sumaDetalles > 0) setValorTotalManual(String(sumaDetalles));
  }, [sumaDetalles]);
  const valorPagado = redondear(valorTotal * PORCENTAJE_PAGO_INICIAL);
  const saldoPendiente = redondear(valorTotal - valorPagado);
  const formatoValor = (n) =>
    `${moneda} ${n.toLocaleString(moneda === "USD" ? "en-US" : "es-CO", {
      minimumFractionDigits: moneda === "USD" ? 2 : 0,
      maximumFractionDigits: moneda === "USD" ? 2 : 0,
    })}`;

  const { precios, error: errorPrecios } = usePreciosDia();

  // Cuando llega el precio del día, completa el precio de las filas de oro que estén vacías.
  useEffect(() => {
    if (!precios) return;
    const precioOro = precioOroPorGramo(precios, moneda);
    setDetalles((actuales) =>
      actuales.map((d) =>
        esOro(d) && d.precio_unitario === ""
          ? {
              ...d,
              precio_unitario: precioOro,
              valor_total: calcularTotalDetalle(d.cantidad, precioOro),
            }
          : d
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [precios]);

  // Al cambiar la moneda se recalcula el precio de las filas de oro.
  const cambiarMoneda = (nuevaMoneda) => {
    setMoneda(nuevaMoneda);
    if (!precios) return;
    const precioOro = precioOroPorGramo(precios, nuevaMoneda);
    setDetalles((actuales) =>
      actuales.map((d) =>
        esOro(d)
          ? {
              ...d,
              precio_unitario: precioOro,
              valor_total: calcularTotalDetalle(d.cantidad, precioOro),
            }
          : d
      )
    );
  };

  const actualizarDetalle = (index, campo, valor) => {
    setDetalles((actuales) =>
      actuales.map((detalle, i) => {
        if (i !== index) {
          return detalle;
        }

        const actualizado = {
          ...detalle,
          [campo]: valor,
        };

        // Si el insumo es oro, el precio unitario sale del precio del día.
        if (campo === "id_insumo" && esOro({ id_insumo: valor })) {
          actualizado.precio_unitario = precioOroPorGramo(precios, moneda);
        }

        if (
          campo === "cantidad" ||
          campo === "precio_unitario" ||
          campo === "id_insumo"
        ) {
          actualizado.valor_total = calcularTotalDetalle(
            actualizado.cantidad,
            actualizado.precio_unitario
          );
        }

        return actualizado;
      })
    );
  };

  // Al elegir el material se limpia la línea: el insumo se elige después, por el código de su ingreso (ORO-001, POL-001...).
  const cambiarMaterial = (index, material) => {
    setDetalles((actuales) =>
      actuales.map((detalle, i) =>
        i !== index
          ? detalle
          : { ...detalle, material, id_insumo: "", id_movimiento: "", cantidad: "", precio_unitario: "", valor_total: "" }
      )
    );
  };

  // Al elegir el ingreso (código) se llenan solos el insumo y la cantidad que tiene registrada; si es oro, también el precio del día.
  const elegirIngreso = (index, idMovimiento) => {
    const ingreso = ingresos.find((g) => String(g.id_movimiento) === String(idMovimiento));
    setDetalles((actuales) =>
      actuales.map((detalle, i) => {
        if (i !== index) return detalle;
        if (!ingreso) {
          return { ...detalle, id_insumo: "", id_movimiento: "", cantidad: "", precio_unitario: "", valor_total: "" };
        }
        const oro = ingreso.tipo_insumo === "ORO";
        const cantidad = String(ingreso.cantidad);
        const precio = oro && precios ? precioOroPorGramo(precios, moneda) : detalle.precio_unitario;
        return {
          ...detalle,
          id_insumo: String(ingreso.id_insumo),
          id_movimiento: String(ingreso.id_movimiento),
          cantidad,
          precio_unitario: precio,
          valor_total: calcularTotalDetalle(cantidad, precio),
        };
      })
    );
  };

  const agregarDetalle = () => {
    setDetalles((actuales) => [
      ...actuales,
      {
        material: "",
        detalle_producto: "",
        id_insumo: "",
        id_movimiento: "",
        cantidad: "",
        precio_unitario: "",
        valor_total: "",
      },
    ]);
  };

  const eliminarDetalle = (index) => {
    setDetalles((actuales) =>
      actuales.filter((_, i) => i !== index)
    );
  };

  const actualizarPago = (index, campo, valor) => {
    setErroresPagos((prev) => (prev[index]?.[campo] ? { ...prev, [index]: { ...prev[index], [campo]: undefined } } : prev));
    setPagos((actuales) =>
      actuales.map((pago, i) =>
        i === index
          ? {
              ...pago,
              [campo]: valor,
            }
          : pago
      )
    );
  };

  const eliminarPago = (index) => {
    setPagos((actuales) =>
      actuales.filter((_, i) => i !== index)
    );
  };

  const [errorFecha, setErrorFecha] = useState("");
  const [errorCliente, setErrorCliente] = useState("");
  const [errorTasa, setErrorTasa] = useState("");
  const [errorValor, setErrorValor] = useState("");
  const [errorDetalles, setErrorDetalles] = useState("");
  const [erroresPagos, setErroresPagos] = useState({});

  const [enviando, setEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState("");

  // Validación en vivo: los campos se revisan mientras se escriben o al salir de ellos (los mismos criterios del guardado).
  const [tocados, setTocados] = useState({});
  const tocar = (campo) => setTocados((p) => (p[campo] ? p : { ...p, [campo]: true }));
  const vivoFecha =
    fechaPedido || tocados.fecha
      ? validarCampo(fechaPedido, { requerido: true, tipo: "date", valorOriginal: datosIniciales.fecha_pedido })
      : "";
  const vivoTasa = moneda === "USD" && tocados.tasa && !(Number(tasaCambio) > 0) ? "Ingrese la tasa de cambio para convertir los dólares" : "";
  const vivoValor = !tocados.valor
    ? ""
    : !(valorTotal > 0)
    ? "El valor total debe ser mayor a 0"
    : valorTotal > 9999999999999999
    ? "El valor total es demasiado grande"
    : "";
  const vivoDetalles = detalles.some((d) => ingresoDe(d) && Number(d.cantidad) > Number(ingresoDe(d).cantidad))
    ? "La cantidad no puede superar la registrada en el insumo"
    : detalles.some((d) => d.detalle_producto.trim().length > 255)
    ? "La descripción del producto admite máximo 255 caracteres"
    : "";
  const vivoPagoFecha = (pago) => {
    if (!pago.fecha_pago) return "";
    const d = fechaLocal(pago.fecha_pago);
    if (!d) return "Fecha no válida";
    return d.getTime() > Date.now() + 60000 ? "La fecha de pago no puede ser futura" : "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorServidor("");

    // La fecha del pedido no puede ser posterior a hoy.
    const msgFecha = validarCampo(fechaPedido, { requerido: true, tipo: "date", valorOriginal: datosIniciales.fecha_pedido });
    const msgTasa =
      moneda === "USD" && !(Number(tasaCambio) > 0) ? "Ingrese la tasa de cambio para convertir los dólares" : "";
    const msgValor = !(valorTotal > 0)
      ? "El valor total debe ser mayor a 0"
      : valorTotal > 9999999999999999
      ? "El valor total es demasiado grande"
      : "";

    const msgDetalles =
      detalles.length === 0
        ? "Agregue al menos un producto al detalle del pedido"
        : detalles.some(
            (d) =>
              !d.detalle_producto.trim() ||
              !d.id_insumo ||
              !d.id_movimiento ||
              !(Number(d.cantidad) > 0) ||
              !(Number(d.precio_unitario) >= 0) ||
              d.precio_unitario === ""
          )
        ? "Complete insumo (código), descripción, cantidad y precio en cada fila del detalle"
        : detalles.some((d) => Number(d.cantidad) > 999999999999 || Number(d.precio_unitario) > 999999999999)
        ? "Hay cantidades o precios demasiado grandes en el detalle"
        : detalles.some((d) => ingresoDe(d) && Number(d.cantidad) > Number(ingresoDe(d).cantidad))
        ? "La cantidad no puede superar la registrada en el insumo"
        : detalles.some((d) => d.detalle_producto.trim().length > 255)
        ? "La descripción del producto admite máximo 255 caracteres"
        : "";

    // Pagos: debe haber al menos uno, con fecha (de hoy y no futura), cuenta y comprobante.
    const errPagos = {};
    if (pagos.length === 0) {
      errPagos.general = "Registre el pago inicial del pedido";
    }
    pagos.forEach((p, i) => {
      const e = {};
      if (!p.fecha_pago) e.fecha_pago = "Campo obligatorio";
      else {
        const d = fechaLocal(p.fecha_pago);
        if (!d) e.fecha_pago = "Fecha no válida";
        else if (d.getTime() > Date.now() + 60000) e.fecha_pago = "La fecha de pago no puede ser futura";
      }
      if ((p.metodo_pago || "TRANSFERENCIA") === "TRANSFERENCIA") {
        if (!p.cuenta_bancaria) e.cuenta_bancaria = "Seleccione la cuenta";
        if (!p.comprobante) e.comprobante = "Adjunte el comprobante";
      }
      if (Object.keys(e).length) errPagos[i] = e;
    });

    const msgCliente = cliente ? "" : "Elige el cliente: escribe su documento o nombre y selecciónalo de la lista";
    setErrorCliente(msgCliente);
    setErrorFecha(msgFecha);
    setErrorTasa(msgTasa);
    setErrorValor(msgValor);
    setErrorDetalles(msgDetalles);
    setErroresPagos(errPagos);
    if (msgCliente || msgFecha || msgTasa || msgValor || msgDetalles || Object.keys(errPagos).length) return;

    // Lo que espera la API: la fecha de entrega, el estado y la producción los define el servidor.
    const datos = {
      id_cliente: Number(cliente),
      id_acopio: idAcopio,
      fecha_pedido: fechaPedido,
      moneda,
      tasa_cambio: moneda === "USD" ? Number(tasaCambio) : null,
      valor_total: valorTotal,

      detalles: detalles.map((detalle) => ({
        id_insumo: Number(detalle.id_insumo),
        id_movimiento: Number(detalle.id_movimiento),
        detalle_producto: detalle.detalle_producto.trim(),
        cantidad: Number(detalle.cantidad),
        precio_unitario: Number(detalle.precio_unitario),
      })),

      // El pago inicial es el 90 % del valor total (calculado arriba). El comprobante (PDF) sube al guardar el pago.
      pagos: pagos.map((pago) => ({
        fecha_pago: pago.fecha_pago,
        valor: Number(valorPagado),
        metodo_pago: pago.metodo_pago || "TRANSFERENCIA",
        cuenta_bancaria: pago.cuenta_bancaria || null,
        comprobante: pago.comprobante || null,
      })),
    };

    setEnviando(true);
    const r = await onGuardar(datos);
    setEnviando(false);
    // Si el servidor rechaza algo, el formulario no se cierra y se muestra el mensaje.
    if (r && !r.ok) setErrorServidor(r.error || "No se pudo guardar el pedido");
  };

  return (
    <form
      className="pedido-form"
      onSubmit={handleSubmit}
    >

      {/* INFORMACIÓN PRINCIPAL */}

      <section className="form-seccion">

        <div className="form-seccion-titulo">
          <h2>Información del pedido</h2>
          <p>
            Registra los datos principales del pedido
          </p>
        </div>

        <div className="form-grid">

          <div className="form-campo">
            <label>Cliente</label>

            <SelectorBuscable
              id="cliente"
              name="cliente"
              opciones={clientes.map((item) => ({
                valor: item.id_cliente,
                titulo: item.nombre,
                documento: item.numero_documento,
                tipoDocumento: item.tipo_documento,
              }))}
              value={String(cliente || "")}
              onChange={(valor) => {
                setCliente(valor);
                setErrorCliente("");
              }}
              placeholder="Escribe el NIT, la cédula o el nombre del cliente"
              textoVacio="Ningún cliente coincide con lo escrito"
              required
            />
            {errorCliente && <span className="err">{errorCliente}</span>}
          </div>

          <div className="form-campo">
            <label>Mina de origen</label>

            <select
              value={mina}
              onChange={(e) => cambiarMina(e.target.value)}
              required
            >
              <option value="">Seleccionar mina</option>
              {minas.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
              <option value={AGREGAR}>+ Agregar mina</option>
            </select>
          </div>

          <div className="form-campo">
            <label>Acopio</label>

            <select
              value={acopio}
              onChange={(e) => cambiarAcopio(e.target.value)}
              disabled={!mina}
              required
            >
              <option value="">{mina ? "Seleccionar acopio" : "Primero selecciona la mina"}</option>
              {acopios.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
              {mina && <option value={AGREGAR}>+ Agregar acopio</option>}
            </select>
          </div>

          <div className="form-campo">
            <label>Fecha del pedido</label>

            <input
              type="datetime-local"
              max={maxFechaHora(modo === "editar" ? datosIniciales.fecha_pedido : undefined)}
              value={fechaPedido}
              onChange={(e) => {
                setFechaPedido(e.target.value);
                setErrorFecha("");
              }}
              onBlur={() => tocar("fecha")}
              required
            />
            {(errorFecha || vivoFecha) && <span className="err">{errorFecha || vivoFecha}</span>}
          </div>

          <div className="form-campo">
            <label>Fecha de entrega</label>
            <input
              type="datetime-local"
              value={fechaEntrega}
              readOnly
            />
            <small>Se calcula automáticamente un mes después de la fecha de inicio del pedido.</small>
          </div>

          {modo === "editar" && (
            <div className="form-campo">
              <label>Estado</label>
              <select value={estado} onChange={(e) => setEstado(e.target.value)} required>
                <option value="ABIERTO">ABIERTO</option>
                <option value="EN_PRODUCCION">EN PRODUCCIÓN</option>
                <option value="LISTO">LISTO</option>
                <option value="ENTREGADO">ENTREGADO</option>
                <option value="ANULADO">ANULADO</option>
              </select>
            </div>
          )}

          <div className="form-campo">
            <label>Moneda</label>

            <select
              value={moneda}
              onChange={(e) =>
                cambiarMoneda(e.target.value)
              }
              required
            >
              <option value="COP">COP</option>
              <option value="USD">USD</option>
            </select>
          </div>

          <div className="form-campo">
            <label>Tasa de cambio</label>

            <MoneyInput currency={"COP"}
              step="0.000001"
              min="0"
              value={tasaCambio}
              onChange={(e) => {
                setTasaCambio(e.target.value);
                setErrorTasa("");
                tocar("tasa");
              }}
              onBlur={() => tocar("tasa")}
              placeholder="Ingrese la tasa de cambio"
              required={moneda === "USD"}
            />
            {(errorTasa || vivoTasa) && <span className="err">{errorTasa || vivoTasa}</span>}
          </div>

          <div className="form-campo">
            <label>Valor total ({moneda})</label>
            <MoneyInput currency={moneda}
              step="0.01"
              min="0"
              value={valorTotalManual !== "" ? valorTotalManual : sumaDetalles || ""}
              onChange={(e) => {
                setValorTotalManual(e.target.value);
                setErrorValor("");
                tocar("valor");
              }}
              onBlur={() => tocar("valor")}
              placeholder="Ingrese el valor total"
              required
            />
            {(errorValor || vivoValor) && <span className="err">{errorValor || vivoValor}</span>}
            <small>Ingresa el valor del pedido; el 90 % y el 10 % se calculan solos.</small>
          </div>

          <div className="form-campo">
            <label>Valor pagado (pago inicial 90 %)</label>
            <input type="text" value={formatoValor(valorPagado)} readOnly />
            <small>Se calcula automáticamente.</small>
          </div>

          <div className="form-campo">
            <label>Saldo pendiente (10 %)</label>
            <input type="text" value={formatoValor(saldoPendiente)} readOnly />
            <small>
              {estado === "ENTREGADO"
                ? "Al guardar como entregado, este saldo se registra como venta."
                : "Se paga al entregar el pedido y ahí pasa a ser una venta."}
            </small>
          </div>

        </div>

      </section>

      {/* DETALLES */}

      <section className="form-seccion">

        <div className="form-seccion-titulo">
          <h2>Detalle del pedido</h2>
          <p>
            Registra los productos del pedido (puede ser más de uno) y el insumo con el que se elaboran
          </p>
        </div>

        <div className="pedido-form-lista">

          {detalles.map((detalle, index) => {
            const oro = materialDe(detalle) === "ORO";

            return (
              <div
                className="pedido-form-item pedido-detalle-form"
                key={index}
              >

                <div className="pedido-detalle-titulo">
                  <strong>Producto {index + 1}</strong>

                  {detalles.length > 1 && (
                    <button
                      type="button"
                      className="btn-eliminar-pedido-item"
                      onClick={() => eliminarDetalle(index)}
                    >
                      Eliminar
                    </button>
                  )}
                </div>

                <div className="form-campo pd-insumo">
                  <label>Material</label>

                  <select
                    value={materialDe(detalle)}
                    onChange={(e) => cambiarMaterial(index, e.target.value)}
                    required
                  >
                    <option value="">Seleccionar material</option>

                    {MATERIALES.map((m) => (
                      <option key={m.valor} value={m.valor}>
                        {m.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>

                {materialDe(detalle) && (
                  <div className="form-campo pd-insumo">
                    <label>{oro ? "Insumo (oro)" : "Insumo (arenas polimetálicas)"}</label>

                    <select
                      value={detalle.id_movimiento}
                      onChange={(e) => elegirIngreso(index, e.target.value)}
                      required
                    >
                      <option value="">Seleccionar código del insumo</option>

                      {ingresosDe(materialDe(detalle), index).map((g) => (
                        <option key={g.id_movimiento} value={g.id_movimiento}>
                          {g.codigo} · {formatoCantidad(g.cantidad)} {g.unidad_medida}
                          {g.acopio ? ` · ${g.acopio}` : ""}
                        </option>
                      ))}
                    </select>
                    {ingresosDe(materialDe(detalle), index).length === 0 && (
                      <small>No hay insumos disponibles de este material. Regístralo primero en Insumos.</small>
                    )}
                  </div>
                )}

                {detalle.id_insumo !== "" && (
                  <>
                    <div className="form-campo pd-descripcion">
                      <label>Descripción del producto</label>

                      <textarea
                        rows="3"
                        value={detalle.detalle_producto}
                        onChange={(e) => actualizarDetalle(index, "detalle_producto", e.target.value)}
                        placeholder="Especificaciones, pureza, presentación, observaciones..."
                        required
                      />
                    </div>

                    <div className="form-campo pd-cantidad">
                      <label>Cantidad{unidadDe(detalle) ? ` (${unidadDe(detalle)})` : ""}</label>

                      <input
                        type="number"
                        step="0.000001"
                        min="0.000001"
                        max={ingresoDe(detalle)?.cantidad}
                        value={detalle.cantidad}
                        onChange={(e) =>
                          actualizarDetalle(index, "cantidad", e.target.value)
                        }
                        required
                      />
                      {ingresoDe(detalle) && (
                        <small>
                          Registrado en {ingresoDe(detalle).codigo}: {formatoCantidad(ingresoDe(detalle).cantidad)}{" "}
                          {ingresoDe(detalle).unidad_medida}
                        </small>
                      )}
                    </div>

                    <div className="form-campo pd-precio">
                      <label>
                        {oro ? `Precio unitario por gramo (${moneda})` : `Precio unitario (${moneda})`}
                      </label>

                      <MoneyInput currency={moneda}
                        step="0.000001"
                        min="0"
                        value={detalle.precio_unitario}
                        readOnly={oro && !!precios}
                        onChange={(e) =>
                          actualizarDetalle(index, "precio_unitario", e.target.value)
                        }
                        placeholder={oro && !precios && !errorPrecios ? "Cargando precio del oro..." : ""}
                        required
                      />
                      {oro && errorPrecios && !precios && (
                        <small>No se pudo obtener el precio del oro; ingrésalo manualmente.</small>
                      )}
                    </div>

                    <div className="form-campo pd-total">
                      <label>Valor total</label>

                      <MoneyInput currency={moneda}
                        value={detalle.valor_total}
                        readOnly
                        required
                      />
                      {detalle.valor_total !== "" && (
                        <small>
                          {Number(detalle.cantidad).toLocaleString("es-CO")}
                          {unidadDe(detalle) ? ` ${unidadDe(detalle)}` : ""} × {formatoValor(Number(detalle.precio_unitario))}
                        </small>
                      )}
                    </div>
                  </>
                )}

              </div>
            );
          })}

        </div>

        <button
          type="button"
          className="btn-agregar-pedido-item"
          onClick={agregarDetalle}
        >
          + Agregar producto
        </button>
        {(vivoDetalles || errorDetalles) && <span className="err">{vivoDetalles || errorDetalles}</span>}

      </section>

      {/* PAGOS */}

      <section className="form-seccion">

        <div className="form-seccion-titulo">
          <h2>Abono inicial del pedido</h2>
          <p>
            El pedido nace con su abono inicial (90 % del valor total). El saldo del 10 % se abona después desde el módulo Abonos.
          </p>
        </div>

        <div className="pedido-form-lista">

          {pagos.map((pago, index) => (
            <div className="pedido-form-item pedido-pago-form" key={index}>

              <div className="form-campo">
                <label>Fecha de pago</label>
                <input
                  type="datetime-local"
                  max={ahoraLocal()}
                  value={pago.fecha_pago}
                  onChange={(e) =>
                    actualizarPago(index, "fecha_pago", e.target.value)
                  }
                />
                {(erroresPagos[index]?.fecha_pago || vivoPagoFecha(pago)) && <span className="err">{erroresPagos[index]?.fecha_pago || vivoPagoFecha(pago)}</span>}
              </div>

              <div className="form-campo">
                <label>Método de pago</label>
                <select
                  value={pago.metodo_pago || "TRANSFERENCIA"}
                  onChange={(e) => {
                    const metodo = e.target.value;
                    actualizarPago(index, "metodo_pago", metodo);
                    if (metodo === "EFECTIVO") {
                      actualizarPago(index, "cuenta_bancaria", "");
                      actualizarPago(index, "comprobante", null);
                      setErroresPagos((prev) => {
                        const nuevos = { ...prev };
                        if (nuevos[index]) {
                          const { cuenta_bancaria, comprobante, ...resto } = nuevos[index];
                          nuevos[index] = resto;
                        }
                        return nuevos;
                      });
                    }
                  }}
                >
                  <option value="TRANSFERENCIA">Transferencia</option>
                  <option value="EFECTIVO">Efectivo</option>
                </select>
              </div>

              <div className="form-campo">
                <label>Valor del pago (90 %)</label>
                <input type="text" value={formatoValor(valorPagado)} readOnly />
                <small>Se trae solo del valor total.</small>
              </div>

              {pago.metodo_pago !== "EFECTIVO" && (
                <>
                <div className="form-campo">
                  <label>Cuenta bancaria</label>
                  <select
                    value={pago.cuenta_bancaria}
                    onChange={(e) =>
                      actualizarPago(index, "cuenta_bancaria", e.target.value)
                    }
                  >
                    <option value="">Seleccionar cuenta</option>
                    <option value="BANCOLOMBIA">Bancolombia</option>
                    <option value="DAVIVIENDA">Davivienda</option>
                  </select>
                  {erroresPagos[index]?.cuenta_bancaria && <span className="err">{erroresPagos[index].cuenta_bancaria}</span>}
                </div>

                <div className="form-campo pedido-comprobante-campo">
                  <label>Comprobante de pago</label>
                  <label
                    className={`btn-adjuntar-comprobante${pago.comprobante ? " adjunto" : ""}`}
                    title={pago.comprobante?.name || ""}
                  >
                    <span>
                      {pago.comprobante
                        ? `✓ ${pago.comprobante.name}`
                        : "Adjuntar comprobante (PDF)"}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) => {
                        // PDF o imagen (JPG/PNG), que no esté vacío y de máximo 5 MB.
                        const { archivo, error } = archivoElegido(e, { extensiones: EXT_PDF });
                        actualizarPago(index, "comprobante", archivo);
                        setErroresPagos((prev) => ({ ...prev, [index]: { ...(prev[index] || {}), comprobante: error || undefined } }));
                      }}
                    />
                  </label>
                  {erroresPagos[index]?.comprobante && <span className="err">{erroresPagos[index].comprobante}</span>}
                </div>
                </>
              )}

            </div>
          ))}

          {erroresPagos.general && <span className="err">{erroresPagos.general}</span>}

        </div>
      </section>

      {/* ACCIONES */}

      {errorServidor && <span className="err">{errorServidor}</span>}

      <div className="form-acciones-pedido">

        <button
          type="button"
          className="btn-cancelar-pedido"
          onClick={onCancelar}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className="btn-guardar-pedido"
          disabled={enviando}
        >
          {modo === "editar"
            ? "Guardar cambios"
            : "Registrar pedido"}
        </button>

      </div>

      {agregandoOrigen &&
        createPortal(
          <div className="venta-modal-backdrop" role="presentation" onMouseDown={cerrarOrigen}>
            <div
              className="venta-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-origen-titulo"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="venta-modal-header">
                <div>
                  <h3 id="modal-origen-titulo">{agregandoOrigen === "mina" ? "Agregar mina" : "Agregar acopio"}</h3>
                  <p>
                    {agregandoOrigen === "mina"
                      ? "Escribe el nombre de la nueva mina."
                      : `Escribe el nombre del nuevo acopio de ${mina}.`}
                  </p>
                </div>
                <button type="button" className="venta-modal-cerrar" onClick={cerrarOrigen} aria-label="Cerrar">×</button>
              </div>
              <input
                type="text"
                autoFocus
                value={nombreOrigen}
                onChange={(e) => {
                  setNombreOrigen(e.target.value);
                  setErrorOrigen("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    confirmarOrigen();
                  }
                  if (e.key === "Escape") cerrarOrigen();
                }}
                placeholder={agregandoOrigen === "mina" ? "Ej. Mina Antioquia" : "Ej. Acopio Medellín"}
              />
              {errorOrigen && <span className="err">{errorOrigen}</span>}
              <div className="venta-modal-acciones">
                <button type="button" className="btn-cancelar-venta" onClick={cerrarOrigen}>Cancelar</button>
                <button type="button" className="btn-guardar-venta" onClick={confirmarOrigen}>
                  {agregandoOrigen === "mina" ? "Agregar mina" : "Agregar acopio"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

    </form>
  );
}