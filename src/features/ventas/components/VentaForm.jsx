import MoneyInput from "@/shared/components/MoneyInput.jsx";
import { useEffect, useMemo, useState } from "react";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import SelectorBuscable from "@/shared/components/SelectorBuscable.jsx";
import { createPortal } from "react-dom";
import { archivoElegido, EXT_PDF_IMAGEN, filtrarSoloDigitos, filtrarSoloLetras, maxFecha, validarFormulario, validarPlaca } from "@/shared/utils/validaciones.js";
import DocumentoAdjunto from "@/shared/components/DocumentoAdjunto.jsx";
import { reutilizablesDe } from "@/shared/services/documentos.js";
import { pagoCompletoPedido, codigoPedido, materialDeInsumo } from "@/features/pedidos/services/pedidos.js";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { crearAcopio, crearMina } from "@/shared/services/inventario.js";
import { CAMPO_FORMULARIO_VENTA } from "@/features/ventas/services/ventas.js";
import { cargarPaises } from "@/shared/services/paises.js";
import { contactoDeCliente } from "@/features/clientes/services/contactosCliente.js";

const DATOS_INICIALES_VACIOS = Object.freeze({});

const ORO = "Oro en lingote";
const ARENAS = "Arenas polimetálicas";

// Convierte "500 g" o "1.000 g/t" en número (el punto es separador de miles).
const numeroDe = (valor) => {
  if (typeof valor === "number") return valor;
  const m = String(valor ?? "").match(/[\d.,]+/);
  if (!m) return 0;
  let t = m[0];
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  else t = t.replace(",", ".");
  return Number(t) || 0;
};

const unidadBaseDe = (material) =>
  material === ORO ? "Gramos" : material === ARENAS ? "g/t" : "";

const crearFormularioVenta = (datos = DATOS_INICIALES_VACIOS) => {
  const cantidadNum = numeroDe(datos.cantidad_numero ?? datos.cantidad);
  const precioUnitario =
    datos.precio_unitario ??
    (cantidadNum > 0 && numeroDe(datos.precio) > 0
      ? Math.round((numeroDe(datos.precio) / cantidadNum) * 100) / 100
      : "");

  return {
    cliente: datos.cliente || "",
    pedido: datos.pedido || "",
    tipo_material: datos.tipo_material || "",
    unidad_medida: datos.unidad_medida || unidadBaseDe(datos.tipo_material),
    cantidad: cantidadNum > 0 ? String(cantidadNum) : "",
    ley: datos.ley || "",
    precio_unitario: precioUnitario,
    moneda: datos.moneda || "COP",
    tasa_cambio: datos.tasa_cambio ?? "",
    fecha: datos.fecha || "",
    pais_destino: datos.pais_destino || "",
    acopio: datos.acopio || "",
    mina: datos.mina || "",
    encargado_transporte: datos.encargado_transporte || "",
    placa_vehiculo: datos.placa_vehiculo || "",
    direccion_puerto: datos.direccion_puerto || "",
    contacto_entrega_nombre: datos.contacto_entrega_nombre || "",
    contacto_entrega_telefono: datos.contacto_entrega_telefono || "",
    estado: datos.estado || "REGISTRADA",
    factura: datos.factura || null,
    resultado_laboratorio: datos.resultado_laboratorio || null,
  };
};

// Reglas comunes; las específicas de oro o arenas se agregan según el material.
const reglasVenta = (material, directa) => ({
  cliente: { requerido: true },
  ...(directa ? {} : { pedido: { requerido: true } }),
  tipo_material: { requerido: true },
  cantidad: { requerido: true, tipo: "number", decimales: 6 },
  ...(material === ARENAS ? { ley: { requerido: true, tipo: "number", decimales: 6 } } : {}),
  precio_unitario: { requerido: true, tipo: "number", decimales: 6 },
  fecha: { requerido: true, tipo: "date" },
  pais_destino: { requerido: true },
  acopio: { requerido: true },
  mina: { requerido: true },
  // La venta solo existe cuando el pedido está 100 % pagado: el transporte se registra aquí.
  encargado_transporte: { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 150 },
  placa_vehiculo: { requerido: true },
  direccion_puerto: { requerido: true, longitudMin: 5, longitudMax: 255 },
  contacto_entrega_nombre: { requerido: true, soloLetras: true, longitudMin: 3, longitudMax: 150 },
  contacto_entrega_telefono: { requerido: true, soloDigitos: true, telefono: true },
});

export default function VentaForm({
  datosIniciales = DATOS_INICIALES_VACIOS,
  onSubmit,
  onCancel,
  modoEdicion = false,
  ventaDirecta = false,
}) {
  // Toda venta nueva sale de un pedido: el pedido define si es oro o arenas.
  // (Las ventas directas de oro antiguas se siguen mostrando y editando.)
  const directa = ventaDirecta || datosIniciales.pedido === "Venta directa";

  const [formulario, setFormulario] = useState(() =>
    ventaDirecta
      ? { ...crearFormularioVenta(datosIniciales), pedido: "Venta directa", tipo_material: ORO, unidad_medida: "Gramos" }
      : crearFormularioVenta(datosIniciales)
  );

  // En REGISTRAR no se reinicia el formulario al cambiar cualquier estado interno.
  // En EDITAR sí se cargan los datos de la venta seleccionada.
  useEffect(() => {
    if (modoEdicion) {
      setFormulario(crearFormularioVenta(datosIniciales));
    }
  }, [modoEdicion, datosIniciales]);

  const [errores, setErrores] = useState({});
  // Países: salen de la API (con respaldo del navegador). Los que se agreguen a mano se guardan aparte.
  const [paisesApi, setPaisesApi] = useState([]);
  const [cargandoPaises, setCargandoPaises] = useState(true);
  const [paisesExtra, setPaisesExtra] = useState(() => {
    try {
      const guardados = JSON.parse(localStorage.getItem("goldmetal_paises_destino"));
      return Array.isArray(guardados) ? guardados : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    let activo = true;
    cargarPaises().then((lista) => {
      if (!activo) return;
      setPaisesApi(lista);
      setCargandoPaises(false);
    });
    return () => {
      activo = false;
    };
  }, []);
  const paises = useMemo(
    () =>
      [...new Set([...paisesApi, ...paisesExtra, formulario.pais_destino].filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, "es")
      ),
    [paisesApi, paisesExtra, formulario.pais_destino]
  );
  const [mostrarNuevoPais, setMostrarNuevoPais] = useState(false);
  const [nuevoPais, setNuevoPais] = useState("");

  // Hasta que no se elija un pedido solo se muestra el selector de pedido.
  const mostrarCampos = directa || !!formulario.pedido;

  const material = formulario.tipo_material;
  const esOro = material === ORO;
  const esArenas = material === ARENAS;
  const unidadBase = unidadBaseDe(material);

  // Pedidos que se pueden relacionar con la venta (listos o entregados y pagados al 100 %).
  // Salen del módulo de pedidos, así que incluyen los pedidos registrados; en edición se conserva el actual.
  const { lista: pedidosAlmacen } = useListaApi("/pedidos");
  const pedidosParaVenta = useMemo(
    () =>
      pedidosAlmacen.filter(
        (p) => (p.estado === "LISTO" || p.estado === "ENTREGADO") && pagoCompletoPedido(p)
      ),
    [pedidosAlmacen]
  );
  const pedidoSeleccionado = useMemo(
    () => pedidosParaVenta.find((p) => codigoPedido(p.id_pedido) === formulario.pedido) || null,
    [formulario.pedido, pedidosParaVenta]
  );
  const opcionesPedido = useMemo(() => {
    const codigos = pedidosParaVenta.map((p) => codigoPedido(p.id_pedido));
    return datosIniciales.pedido && datosIniciales.pedido !== "Venta directa" && !codigos.includes(datosIniciales.pedido)
      ? [...codigos, datosIniciales.pedido]
      : codigos;
  }, [datosIniciales.pedido, pedidosParaVenta]);

  // Materiales que trae el pedido seleccionado.
  const materialesDelPedido = useMemo(() => {
    if (!pedidoSeleccionado) return [];
    return [...new Set(pedidoSeleccionado.detalles.map((d) => materialDeInsumo(d)))];
  }, [pedidoSeleccionado]);

  useEffect(() => {
    if (unidadBase && !formulario.unidad_medida) {
      setFormulario((prev) => ({ ...prev, unidad_medida: unidadBase }));
    }
  }, [unidadBase]);

  useEffect(() => {
    localStorage.setItem("goldmetal_paises_destino", JSON.stringify(paisesExtra));
  }, [paisesExtra]);

  // Valor total de la venta = cantidad × precio unitario.
  const cantidadNum = Number(formulario.cantidad) || 0;
  const precioNum = Number(formulario.precio_unitario) || 0;
  const valorTotal = cantidadNum > 0 && precioNum >= 0 ? cantidadNum * precioNum : 0;
  const formatoValor = (n) =>
    `${formulario.moneda || "COP"} ${n.toLocaleString(formulario.moneda === "USD" ? "en-US" : "es-CO", {
      minimumFractionDigits: formulario.moneda === "USD" ? 2 : 0,
      maximumFractionDigits: formulario.moneda === "USD" ? 2 : 0,
    })}`;

  // Carga en el formulario los datos del material elegido dentro del pedido.
  const datosDePedido = (pedido, materialElegido) => {
    const detalles = pedido.detalles.filter((d) => materialDeInsumo(d) === materialElegido);
    const cantidad = detalles.reduce((acc, d) => acc + d.cantidad, 0);
    const total = detalles.reduce((acc, d) => acc + d.cantidad * d.precio_unitario, 0);
    return {
      tipo_material: materialElegido,
      unidad_medida: unidadBaseDe(materialElegido),
      cantidad: cantidad ? String(cantidad) : "",
      precio_unitario: cantidad ? Math.round((total / cantidad) * 100) / 100 : "",
    };
  };

  const cambiarPedido = (codigo) => {
    const pedido = pedidosParaVenta.find((p) => codigoPedido(p.id_pedido) === codigo);
    if (!pedido) {
      setFormulario((prev) => ({ ...prev, pedido: codigo }));
      return;
    }
    const primerMaterial = materialDeInsumo(pedido.detalles[0]);
    setFormulario((prev) => ({
      ...prev,
      pedido: codigo,
      cliente: pedido.cliente,
      contacto_entrega_nombre: prev.contacto_entrega_nombre || contactoDeCliente(pedido.cliente)?.nombre || pedido.cliente,
      contacto_entrega_telefono: prev.contacto_entrega_telefono || contactoDeCliente(pedido.cliente)?.telefono || "",
      moneda: pedido.moneda,
      acopio: pedido.acopio || prev.acopio,
      mina: pedido.mina || prev.mina,
      ley: "",
      ...datosDePedido(pedido, primerMaterial),
    }));
    setErrores((prev) => ({ ...prev, pedido: undefined, cliente: undefined }));
  };

  // Mina y acopio: primero se elige la mina y el acopio sale solo de esa mina.
  // Ambas listas terminan con la opción de agregar una nueva.
  const AGREGAR = "__AGREGAR__";
  const [versionOrigenes, setVersionOrigenes] = useState(0);
  const [agregandoOrigen, setAgregandoOrigen] = useState(null); // "mina" | "acopio" | null
  const [nombreOrigen, setNombreOrigen] = useState("");
  const [errorOrigen, setErrorOrigen] = useState("");
  // versionOrigenes fuerza a recalcular las listas cuando se agrega una mina o un acopio.
  void versionOrigenes;
  // Minas con sus acopios y clientes salen de la base de datos (si ya estaban cargados, se ven al instante).
  const { lista: minasApi, recargar: recargarMinas } = useListaApi("/catalogos/minas");
  const { lista: clientesApi } = useListaApi("/clientes");
  const [enviando, setEnviando] = useState(false);
  const minaElegida = minasApi.find((m) => m.nombre === formulario.mina);
  const minas = [...new Set([...minasApi.filter((m) => m.estado === "ACTIVO").map((m) => m.nombre), formulario.mina].filter(Boolean))];
  const acopios = [...new Set([...(minaElegida ? minaElegida.acopios.filter((a) => a.estado === "ACTIVO").map((a) => a.nombre) : []), formulario.acopio].filter(Boolean))];
  const clientesDisponibles = clientesApi.filter((c) => c.estado === "ACTIVO" || c.nombre === datosIniciales.cliente);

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
    setFormulario((prev) => ({
      ...prev,
      mina: valor,
      // El acopio solo vale si pertenece a la mina elegida.
      acopio: valor && (minasApi.find((m) => m.nombre === valor)?.acopios || []).some((a) => a.nombre === prev.acopio) ? prev.acopio : "",
    }));
    setErrores((prev) => ({ ...prev, mina: undefined }));
  };
  const cambiarAcopio = (valor) => {
    if (valor === AGREGAR) {
      abrirOrigen("acopio");
      return;
    }
    setFormulario((prev) => ({ ...prev, acopio: valor }));
    setErrores((prev) => ({ ...prev, acopio: undefined }));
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
    setFormulario((prev) =>
      agregandoOrigen === "mina" ? { ...prev, mina: r.datos.nombre, acopio: "" } : { ...prev, acopio: r.datos.nombre }
    );
    cerrarOrigen();
  };

  const agregarPais = () => {
    const pais = nuevoPais.trim().replace(/\s+/g, " ");
    if (!pais) return;
    const existente = paises.find((item) => item.toLowerCase() === pais.toLowerCase());
    if (existente) {
      setFormulario((prev) => ({ ...prev, pais_destino: existente }));
    } else {
      setPaisesExtra((prev) => [...prev, pais]);
      setFormulario((prev) => ({ ...prev, pais_destino: pais }));
    }
    setNuevoPais("");
    setMostrarNuevoPais(false);
  };

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    // El error que dejó el guardado o el servidor se quita al modificar el campo; desde ahí manda la validación en vivo.
    setErrores((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));

    if (name === "tipo_material") {
      // Con un pedido, el material cambia los datos que trae el pedido para ese material.
      if (pedidoSeleccionado && !directa) {
        setFormulario((prev) => ({ ...prev, ley: "", ...datosDePedido(pedidoSeleccionado, value) }));
      } else {
        setFormulario((prev) => ({
          ...prev,
          tipo_material: value,
          unidad_medida: unidadBaseDe(value),
          ley: "",
        }));
      }
      setErrores((prev) => ({ ...prev, tipo_material: undefined, unidad_medida: undefined }));
      return;
    }

    const limpio =
      name === "encargado_transporte" || name === "contacto_entrega_nombre"
        ? filtrarSoloLetras(value)
        : name === "contacto_entrega_telefono"
        ? filtrarSoloDigitos(value)
        : value;

    setFormulario((prev) => ({
      ...prev,
      [name]: limpio,
    }));
  };

  // Documentos que este cliente ya tuvo en ventas anteriores (se ofrecen para traerlos sin volver a subirlos).
  const idClienteElegido = (clientesApi.find((c) => c.nombre === formulario.cliente) || {}).id_cliente;
  const [sugeridos, setSugeridos] = useState({});
  useEffect(() => {
    let vigente = true;
    setSugeridos({});
    if (!idClienteElegido) return undefined;
    reutilizablesDe("venta", idClienteElegido).then((r) => {
      if (vigente && r.ok) setSugeridos(Object.fromEntries(r.datos.map((d) => [d.tipo, d])));
    });
    return () => {
      vigente = false;
    };
  }, [idClienteElegido]);

  const usarAnterior = (campo, doc) => {
    setErrores((prev) => ({ ...prev, [campo]: undefined }));
    setFormulario((prev) => ({ ...prev, [campo]: { ...doc, reutilizado: true } }));
  };

  const manejarArchivoDocumento = (e) => {
    const { name } = e.target;
    // PDF o imagen (JPG/PNG), que no esté vacío y de máximo 5 MB.
    const { archivo, error } = archivoElegido(e, { extensiones: EXT_PDF_IMAGEN });
    setErrores((prev) => ({ ...prev, [name]: error || undefined }));
    setFormulario((prev) => ({ ...prev, [name]: archivo }));
  };

  // Las mismas reglas sirven para validar en vivo (mientras se escribe) y al guardar.
  const calcularErrores = (v) => {
    // La fecha de la venta no puede ser posterior a hoy; al editar solo se revisa si se cambió.
    const reglas = reglasVenta(material, directa);
    reglas.fecha = { ...reglas.fecha, valorOriginal: modoEdicion ? datosIniciales.fecha : undefined };
    const e = validarFormulario(v, reglas);

    if (!e.placa_vehiculo) {
      const errPlaca = validarPlaca(v.placa_vehiculo);
      if (errPlaca) e.placa_vehiculo = errPlaca;
    }
    // Una venta nunca puede superar lo que trae el pedido pagado.
    if (!directa && pedidoSeleccionado && !e.cantidad) {
      const maximo = pedidoSeleccionado.detalles
        .filter((d) => materialDeInsumo(d) === material)
        .reduce((acc, d) => acc + d.cantidad, 0);
      if (maximo > 0 && Number(v.cantidad) > maximo) {
        e.cantidad = `No puede superar la cantidad del pedido (${maximo})`;
      }
    }

    if (v.moneda === "USD" && !(Number(v.tasa_cambio) > 0)) e.tasa_cambio = "Ingrese la tasa de cambio para convertir los dólares";
    return e;
  };
  const vivo = useErroresVivo(formulario, calcularErrores);
  // Lo que se pinta: lo que dejó el guardado/servidor y, si no hay, lo que dice la validación en vivo.
  const ver = { ...vivo.errores };
  Object.entries(errores).forEach(([campo, mensaje]) => {
    if (mensaje) ver[campo] = mensaje; // un valor vacío significa "sin error": deja pasar lo de la validación en vivo
  });
  // El cliente es un buscador: mientras se escribe para buscar no se marca error (solo al guardar).
  const alCambiarVivo = (e) => {
    if (e?.target?.name === "cliente") return;
    vivo.alCambiar(e);
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();

    const nuevosErrores = vivo.validar();
    if (!formulario.factura) nuevosErrores.factura = "Adjunte la factura";
    if (!formulario.resultado_laboratorio) nuevosErrores.resultado_laboratorio = "Adjunte el resultado de laboratorio";

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    // onSubmit guarda en la base de datos y devuelve { ok, error, campo, estado }: si falló, el mensaje se muestra junto
    // al campo que corresponde (un 409 es falta de existencias) o, si no hay campo, sobre los botones.
    setEnviando(true);
    const r = await onSubmit({
      ...formulario,
      origen: directa ? "DIRECTA" : "PEDIDO",
      id_pedido: pedidoSeleccionado?.id_pedido ?? null,
      cantidad: cantidadNum,
      ley: esArenas ? Number(formulario.ley) : null,
      precio_unitario: precioNum,
      valor_total: valorTotal,
      // Compatibilidad con el listado: "precio" es el valor total de la venta.
      precio: String(valorTotal),
      // Solo los documentos recién elegidos (los ya guardados no se vuelven a subir).
      // Los traídos de una venta anterior del mismo cliente viajan como { tipo, desde } (el servidor guarda una copia).
      archivos: [
        ["FACTURA", formulario.factura],
        ["RESULTADO_LABORATORIO", formulario.resultado_laboratorio],
      ]
        .filter(([, archivo]) => archivo instanceof Blob || (archivo && archivo.reutilizado))
        .map(([tipo, archivo]) => (archivo instanceof Blob ? { tipo, archivo } : { tipo, desde: archivo.id_documento })),
    });
    setEnviando(false);
    if (r && r.ok === false) {
      setErrores({ [CAMPO_FORMULARIO_VENTA[r.campo] || (r.estado === 409 ? "cantidad" : "general")]: r.error });
    }
  };

  const etiquetaCantidad = esArenas ? "Cantidad (g/t)" : esOro ? "Cantidad (gramos)" : "Cantidad";
  const etiquetaPrecio = esArenas ? "Precio por tonelada" : esOro ? "Precio por gramo" : "Precio unitario";

  return (
    <form
      className="venta-form"
      onSubmit={manejarSubmit}
      onChange={alCambiarVivo}
      onBlur={alCambiarVivo}
    >

      {/* =========================================
          INFORMACIÓN DE LA VENTA
      ========================================= */}

      <section className="form-seccion">

        <div className="form-seccion-titulo">
          <h2>Información de la venta</h2>
          <p>Registra los datos principales de la operación comercial.</p>
        </div>

        <div className="form-grid">

          {/* PEDIDO: las ventas de producción nacen del pedido pagado completamente */}

          {!directa && (
            <div className="form-campo">
              <label htmlFor="pedido">Pedido</label>
              <select
                id="pedido"
                name="pedido"
                value={formulario.pedido}
                onChange={(e) => cambiarPedido(e.target.value)}
                disabled={modoEdicion}
                required
              >
                <option value="">Seleccione el pedido</option>
                {opcionesPedido.map((codigo) => {
                  const ped = pedidosParaVenta.find((p) => codigoPedido(p.id_pedido) === codigo);
                  return (
                    <option key={codigo} value={codigo}>
                      {ped ? `${codigo} · ${ped.cliente}` : codigo}
                    </option>
                  );
                })}
              </select>
              {ver.pedido && <span className="err">{ver.pedido}</span>}
              {pedidoSeleccionado && (
                <small>
                  Pedido {formulario.pedido} · valor total {pedidoSeleccionado.moneda}{" "}
                  {pedidoSeleccionado.valor_total.toLocaleString("es-CO")}. Los datos se cargan desde el pedido.
                </small>
              )}
            </div>
          )}

          {mostrarCampos && (
          <>
          {/* CLIENTE */}

          <div className="form-campo">
            <label htmlFor="cliente">Cliente</label>
            <SelectorBuscable
              id="cliente"
              name="cliente"
              opciones={clientesDisponibles.map((c) => ({
                valor: c.nombre,
                titulo: c.nombre,
                documento: c.numero_documento,
                tipoDocumento: c.tipo_documento,
              }))}
              value={formulario.cliente}
              onChange={(valor) => manejarCambio({ target: { name: "cliente", value: valor } })}
              placeholder="Escribe el NIT, la cédula o el nombre del cliente"
              textoVacio="Ningún cliente coincide con lo escrito"
              disabled={!directa && !!pedidoSeleccionado}
              required
            />
            {ver.cliente && <span className="err">{ver.cliente}</span>}
          </div>

          {/* TIPO DE MATERIAL */}

          <div className="form-campo">
            <label htmlFor="tipo_material">Tipo de material</label>
            <select
              id="tipo_material"
              name="tipo_material"
              value={formulario.tipo_material}
              onChange={manejarCambio}
              disabled={directa || (pedidoSeleccionado ? materialesDelPedido.length <= 1 : !modoEdicion)}
              required
            >
              <option value="">
                {!directa && !formulario.pedido ? "Se define con el pedido" : "Seleccione"}
              </option>
              {(directa || !pedidoSeleccionado || materialesDelPedido.includes(ORO)) && (
                <option value={ORO}>Oro en lingote</option>
              )}
              {!directa && (!pedidoSeleccionado || materialesDelPedido.includes(ARENAS)) && (
                <option value={ARENAS}>Arenas polimetálicas</option>
              )}
            </select>
            {ver.tipo_material && <span className="err">{ver.tipo_material}</span>}
          </div>

          {/* UNIDAD DE MEDIDA */}

          <div className="form-campo">
            <label htmlFor="unidad_medida">Unidad de medida</label>
            <select
              id="unidad_medida"
              name="unidad_medida"
              value={formulario.unidad_medida}
              onChange={manejarCambio}
              required
              disabled={!material}
            >
              <option value="">
                {material ? "Seleccione la unidad" : "Seleccione primero el material"}
              </option>
              {unidadBase && <option value={unidadBase}>{unidadBase}</option>}
            </select>
          </div>

          {/* DATOS SEGÚN EL MATERIAL */}

          {material && (
            <>
              <div className="form-campo">
                <label htmlFor="cantidad">{etiquetaCantidad}</label>
                <input
                  id="cantidad"
                  name="cantidad"
                  type="number"
                  step="0.000001"
                  min="0"
                  value={formulario.cantidad}
                  onChange={manejarCambio}
                  placeholder="Ingrese la cantidad"
                  required
                />
                {ver.cantidad && <span className="err">{ver.cantidad}</span>}
              </div>

              {esArenas && (
                <div className="form-campo">
                  <label htmlFor="ley">Ley (gramos por tonelada)</label>
                  <input
                    id="ley"
                    name="ley"
                    type="number"
                    step="0.0001"
                    min="0"
                    value={formulario.ley}
                    onChange={manejarCambio}
                    placeholder="Ej. 12.5"
                    required
                  />
                  {ver.ley && <span className="err">{ver.ley}</span>}
                </div>
              )}

              <div className="form-campo">
                <label htmlFor="precio_unitario">{etiquetaPrecio}</label>
                <MoneyInput currency={formulario.moneda}
                  id="precio_unitario"
                  name="precio_unitario"
                  step="0.000001"
                  min="0"
                  value={formulario.precio_unitario}
                  onChange={manejarCambio}
                  placeholder="Ingrese el precio"
                  required
                />
                {ver.precio_unitario && <span className="err">{ver.precio_unitario}</span>}
              </div>

              <div className="form-campo">
                <label htmlFor="moneda">Moneda</label>
                <select
                  id="moneda"
                  name="moneda"
                  value={formulario.moneda}
                  onChange={manejarCambio}
                  disabled={!directa && !!pedidoSeleccionado}
                  required
                >
                  <option value="">Seleccione la moneda</option>
                  <option value="COP">COP - Peso colombiano</option>
                  <option value="USD">USD - Dólar estadounidense</option>
                </select>
              </div>

              {formulario.moneda === "USD" && (
                <div className="form-campo">
                  <label htmlFor="tasa_cambio">Tasa de cambio (COP por USD)</label>
                  <MoneyInput currency={"COP"}
                    id="tasa_cambio"
                    name="tasa_cambio"
                    min="0"
                    step="any"
                    value={formulario.tasa_cambio}
                    onChange={manejarCambio}
                    placeholder="Ej. 4000"
                  />
                  {ver.tasa_cambio && <span className="err">{ver.tasa_cambio}</span>}
                </div>
              )}

              <div className="form-campo">
                <label>Valor total de la venta</label>
                <input type="text" value={formatoValor(valorTotal)} readOnly />
                <small>
                  {cantidadNum > 0 && precioNum >= 0
                    ? `${cantidadNum.toLocaleString("es-CO")} × ${formatoValor(precioNum)}`
                    : "Cantidad × precio"}
                </small>
              </div>
            </>
          )}

          {/* FECHA */}

          <div className="form-campo">
            <label htmlFor="fecha">Fecha</label>
            <input
              id="fecha"
              name="fecha"
              type="date"
              max={maxFecha(modoEdicion ? datosIniciales?.fecha : undefined)}
              value={formulario.fecha}
              onChange={manejarCambio}
              required
            />
            {ver.fecha && <span className="err">{ver.fecha}</span>}
          </div>

          {/* PAÍS DESTINO */}

          <div className="form-campo">
            <label htmlFor="pais_destino">País destino</label>
            <select
              id="pais_destino"
              name="pais_destino"
              value={formulario.pais_destino}
              onChange={(e) => {
                if (e.target.value === "__AGREGAR_PAIS__") {
                  setMostrarNuevoPais(true);
                  return;
                }
                manejarCambio(e);
              }}
              required
              disabled={cargandoPaises && !formulario.pais_destino}
            >
              <option value="">{cargandoPaises ? "Cargando países..." : "Seleccione el país destino"}</option>
              {paises.map((pais) => (
                <option key={pais} value={pais}>{pais}</option>
              ))}
              <option value="__AGREGAR_PAIS__">+ Agregar país</option>
            </select>
            {ver.pais_destino && <span className="err">{ver.pais_destino}</span>}
          </div>

          {/* MINA Y ACOPIO DE ORIGEN (el acopio depende de la mina) */}

          <div className="form-campo">
            <label htmlFor="mina">Mina de origen</label>
            <select
              id="mina"
              name="mina"
              value={formulario.mina}
              onChange={(e) => cambiarMina(e.target.value)}
              required
            >
              <option value="">Seleccione la mina</option>
              {minas.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
              <option value={AGREGAR}>+ Agregar mina</option>
            </select>
            {ver.mina && <span className="err">{ver.mina}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="acopio">Acopio de origen</label>
            <select
              id="acopio"
              name="acopio"
              value={formulario.acopio}
              onChange={(e) => cambiarAcopio(e.target.value)}
              disabled={!formulario.mina}
              required
            >
              <option value="">{formulario.mina ? "Seleccione el acopio" : "Primero seleccione la mina"}</option>
              {acopios.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
              {formulario.mina && <option value={AGREGAR}>+ Agregar acopio</option>}
            </select>
            {ver.acopio && <span className="err">{ver.acopio}</span>}
          </div>

          {modoEdicion && (
            <div className="form-campo">
              <label htmlFor="estado">Estado</label>
              <select id="estado" name="estado" value={formulario.estado} onChange={manejarCambio} required>
                <option value="REGISTRADA">REGISTRADA</option>
                <option value="DESPACHADA">DESPACHADA</option>
                <option value="ENTREGADA">ENTREGADA</option>
              </select>
            </div>
          )}

          </>
          )}

        </div>

      </section>

      {mostrarCampos && (
      <>
      {/* =========================================
          TRANSPORTE (la venta ya está 100 % pagada)
      ========================================= */}

      <section className="form-seccion">

        <div className="form-seccion-titulo">
          <h2>Información de transporte</h2>
          <p>Datos de quien transporta el material. La venta se registra cuando el pedido ya está pagado por completo.</p>
        </div>

        <div className="form-grid">
          <div className="form-campo">
            <label htmlFor="encargado_transporte">Encargado de transporte</label>
            <input
              id="encargado_transporte"
              name="encargado_transporte"
              type="text"
              value={formulario.encargado_transporte}
              onChange={manejarCambio}
              placeholder="Ingrese el encargado de transporte"
              required
            />
            {ver.encargado_transporte && <span className="err">{ver.encargado_transporte}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="placa_vehiculo">Placa del vehículo</label>
            <input
              id="placa_vehiculo"
              name="placa_vehiculo"
              type="text"
              value={formulario.placa_vehiculo}
              onChange={(e) =>
                manejarCambio({ target: { name: "placa_vehiculo", value: e.target.value.toUpperCase() } })
              }
              placeholder="Ej. ABC123"
              maxLength={10}
              required
            />
            {ver.placa_vehiculo && <span className="err">{ver.placa_vehiculo}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="direccion_puerto">Dirección del puerto</label>
            <input
              id="direccion_puerto"
              name="direccion_puerto"
              type="text"
              value={formulario.direccion_puerto}
              onChange={manejarCambio}
              placeholder="Ej. Puerto de Cartagena, Terminal Contecar"
              required
            />
            {ver.direccion_puerto && <span className="err">{ver.direccion_puerto}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="contacto_entrega_nombre">Nombre del cliente que recibe</label>
            <input
              id="contacto_entrega_nombre"
              name="contacto_entrega_nombre"
              type="text"
              value={formulario.contacto_entrega_nombre}
              onChange={manejarCambio}
              placeholder="Persona del cliente que recibe la entrega"
              required
            />
            {ver.contacto_entrega_nombre && <span className="err">{ver.contacto_entrega_nombre}</span>}
          </div>

          <div className="form-campo">
            <label htmlFor="contacto_entrega_telefono">Número de contacto para la entrega</label>
            <input
              id="contacto_entrega_telefono"
              name="contacto_entrega_telefono"
              type="text"
              inputMode="numeric"
              value={formulario.contacto_entrega_telefono}
              onChange={manejarCambio}
              placeholder="Ingrese el número de teléfono"
              required
            />
            {ver.contacto_entrega_telefono && <span className="err">{ver.contacto_entrega_telefono}</span>}
          </div>
        </div>

      </section>

      {/* =========================================
          DOCUMENTOS LEGALES
      ========================================= */}

      <section className="form-seccion">

        <div className="form-seccion-titulo">
          <h2>Documentos legales de la venta</h2>
          <p>Registra la documentación legal asociada a la venta.</p>
        </div>

        <div className="documentos-unificados-grid">
          <DocumentoAdjunto
            titulo="Factura"
            name="factura"
            value={formulario.factura}
            sugerido={sugeridos.FACTURA}
            onUsarSugerido={(doc) => usarAnterior("factura", doc)}
            onChange={manejarArchivoDocumento}
            accept=".pdf,image/*"
            error={ver.factura}
          />

          <DocumentoAdjunto
            titulo="Resultado de laboratorio"
            name="resultado_laboratorio"
            value={formulario.resultado_laboratorio}
            sugerido={sugeridos.RESULTADO_LABORATORIO}
            onUsarSugerido={(doc) => usarAnterior("resultado_laboratorio", doc)}
            onChange={manejarArchivoDocumento}
            accept=".pdf,image/*"
            error={ver.resultado_laboratorio}
          />
        </div>

      </section>

      </>
      )}

      {/* =========================================
          ACCIONES
      ========================================= */}

      {ver.general && <span className="err">{ver.general}</span>}

      <div className="form-acciones-venta">

        <button type="button" className="btn-cancelar-venta" onClick={onCancel}>
          Cancelar
        </button>

        <button type="submit" className="btn-guardar-venta" disabled={!mostrarCampos || enviando}>
          {enviando ? "Guardando..." : modoEdicion ? "Guardar cambios" : "Registrar venta"}
        </button>

      </div>

      {mostrarNuevoPais && (
        <div className="venta-modal-backdrop" role="presentation" onMouseDown={() => setMostrarNuevoPais(false)}>
          <div className="venta-modal" role="dialog" aria-modal="true" aria-labelledby="modal-pais-titulo" onMouseDown={(e) => e.stopPropagation()}>
            <div className="venta-modal-header">
              <div>
                <h3 id="modal-pais-titulo">Agregar país</h3>
                <p>Escribe el nuevo país que quieres añadir a la lista.</p>
              </div>
              <button type="button" className="venta-modal-cerrar" onClick={() => setMostrarNuevoPais(false)} aria-label="Cerrar">×</button>
            </div>
            <input
              type="text"
              value={nuevoPais}
              onChange={(e) => setNuevoPais(e.target.value)}
              placeholder="Ej. Canadá"
              autoFocus
            />
            <div className="venta-modal-acciones">
              <button type="button" className="btn-cancelar-venta" onClick={() => setMostrarNuevoPais(false)}>Cancelar</button>
              <button type="button" className="btn-guardar-venta" onClick={agregarPais}>Agregar país</button>
            </div>
          </div>
        </div>
      )}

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
                      : `Escribe el nombre del nuevo acopio de ${formulario.mina}.`}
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