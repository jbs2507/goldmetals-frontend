import React, { useEffect, useRef, useState } from "react";
import MoneyInput from "@/shared/components/MoneyInput.jsx";
import SelectorBuscable from "@/shared/components/SelectorBuscable.jsx";
import { createPortal } from "react-dom";
import { archivoElegido, maxFecha, validarFormulario } from "@/shared/utils/validaciones.js";
import DocumentoAdjunto from "@/shared/components/DocumentoAdjunto.jsx";
import { reutilizablesDe } from "@/shared/services/documentos.js";
import { CAMPO_FORMULARIO, formatoValorCompra } from "@/features/compras/services/compras.js";
import { useListaApi } from "@/shared/hooks/useListaApi.js";
import { crearAcopio, crearMina } from "@/shared/services/inventario.js";
import { useErroresVivo } from "@/shared/hooks/useErroresVivo.js";
import { crearLeyDesdeCompra } from "@/features/leyes/services/leyes.js";
import { cargarDepartamentos } from "@/shared/services/divipola.js";
import { api, intentar } from "@/shared/services/api.js";

const REGLAS_COMPRA = {
  fechaCompra: { requerido: true, tipo: "date" },
  idProveedor: { requerido: true },
  idAcopio: { requerido: true },
  peso: { requerido: true, tipo: "number", decimales: 6 },
  idLey: { requerido: true },
  precioUnitario: { requerido: true, tipo: "number", decimales: 6 },
  valorRegalias: { tipo: "number", decimales: 2 },
};

const CompraForm = ({
  onSubmit,
  onCancel,
  compraInicial = null,
}) => {
  const [formulario, setFormulario] = useState({
    fechaCompra: compraInicial?.fechaCompra || "",
    idProveedor: compraInicial?.idProveedor || "",
    idAcopio: compraInicial?.idAcopio || "",
    departamento: compraInicial?.departamento || "", // dónde se hace la compra
    moneda: compraInicial?.moneda || "COP",
    tasaCambio: compraInicial?.tasaCambio || "",
    // Insumo y mina de la línea (vacíos en una compra nueva: el servidor usa el insumo "Oro").
    idInsumo: compraInicial?.idInsumo || "",
    idMina: compraInicial?.idMina || "",
    peso: compraInicial?.peso || "",
    idLey: compraInicial?.idLey || "",
    precioUnitario: compraInicial?.precioUnitario || "",
    valorRegalias: compraInicial?.valorRegalias || "",
    certificadoOrigen: compraInicial?.certificadoOrigen || null,
    resultadoLaboratorio: compraInicial?.resultadoLaboratorio || null,
    factura: compraInicial?.factura || null,
  });

  // Mina y acopio: primero se elige la mina y el acopio sale solo de esa mina (vienen de la base de datos).
  // Ambas listas terminan con la opción de agregar una nueva.
  const AGREGAR = "__AGREGAR__";
  const { lista: minasApi, recargar: recargarMinas } = useListaApi("/catalogos/minas");
  const [idMinaElegida, setIdMinaElegida] = useState("");
  const [agregandoOrigen, setAgregandoOrigen] = useState(null); // "mina" | "acopio" | null
  const [nombreOrigen, setNombreOrigen] = useState("");
  const [errorOrigen, setErrorOrigen] = useState("");

  // Al editar, la mina sale del acopio que ya tenía la compra.
  useEffect(() => {
    if (idMinaElegida || !formulario.idAcopio) return;
    const mina = minasApi.find((m) => m.acopios.some((a) => String(a.id_acopio) === String(formulario.idAcopio)));
    if (mina) setIdMinaElegida(String(mina.id_mina));
  }, [minasApi, formulario.idAcopio, idMinaElegida]);

  const minaElegida = minasApi.find((m) => String(m.id_mina) === String(idMinaElegida));

  // Departamento donde se hace la compra (DIVIPOLA/DANE). Al elegirlo, solo salen las minas de ese departamento (y las que aún no tienen uno).
  const [departamentos, setDepartamentos] = useState([]);
  useEffect(() => {
    let vigente = true;
    cargarDepartamentos().then((r) => vigente && setDepartamentos(r.departamentos.map((d) => d.nombre)));
    return () => { vigente = false; };
  }, []);
  const sinTildes = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const departamentosOpciones =
    formulario.departamento && !departamentos.some((d) => sinTildes(d) === sinTildes(formulario.departamento))
      ? [formulario.departamento, ...departamentos]
      : departamentos;
  const minasDisponibles = minasApi.filter(
    (m) =>
      (m.estado === "ACTIVO" || String(m.id_mina) === String(idMinaElegida)) &&
      (String(m.id_mina) === String(idMinaElegida) ||
        !formulario.departamento ||
        !m.departamento ||
        sinTildes(m.departamento) === sinTildes(formulario.departamento))
  );
  const acopiosDisponibles = (minaElegida ? minaElegida.acopios : []).filter(
    (a) => a.estado === "ACTIVO" || String(a.id_acopio) === String(formulario.idAcopio)
  );

  const cambiarMina = (valor) => {
    if (valor === AGREGAR) {
      abrirOrigen("mina");
      return;
    }
    setIdMinaElegida(valor);
    // El acopio elegido solo vale si pertenece a la nueva mina.
    const nueva = minasApi.find((m) => String(m.id_mina) === valor);
    setFormulario((anterior) => ({
      ...anterior,
      idMina: valor,
      departamento: nueva && nueva.departamento ? nueva.departamento : anterior.departamento,
      idAcopio: nueva && nueva.acopios.some((a) => String(a.id_acopio) === String(anterior.idAcopio)) ? anterior.idAcopio : "",
    }));
    setErrores((prev) => ({ ...prev, idAcopio: undefined }));
  };

  const cambiarDepartamento = (valor) => {
    // Si la mina elegida es de otro departamento, ya no corresponde: se limpia junto con su acopio.
    const incompatible = Boolean(minaElegida && minaElegida.departamento && valor && sinTildes(minaElegida.departamento) !== sinTildes(valor));
    if (incompatible) setIdMinaElegida("");
    setFormulario((anterior) => ({ ...anterior, departamento: valor, ...(incompatible ? { idMina: "", idAcopio: "" } : {}) }));
    setErrores((prev) => ({ ...prev, departamento: undefined }));
  };

  const cambiarAcopio = (valor) => {
    if (valor === AGREGAR) {
      abrirOrigen("acopio");
      return;
    }
    setFormulario((anterior) => ({ ...anterior, idAcopio: valor }));
    setErrores((prev) => ({ ...prev, idAcopio: undefined }));
  };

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
  // La mina o el acopio nuevo se guarda en la base de datos y queda elegido.
  const confirmarOrigen = async () => {
    const r =
      agregandoOrigen === "mina"
        ? await crearMina({ nombre: nombreOrigen, departamento: formulario.departamento || undefined })
        : await crearAcopio({ id_mina: minaElegida?.id_mina, nombre: nombreOrigen });
    if (!r.ok) {
      setErrorOrigen(r.error);
      return;
    }
    await recargarMinas();
    if (agregandoOrigen === "mina") {
      setIdMinaElegida(String(r.datos.id_mina));
      setFormulario((anterior) => ({ ...anterior, idMina: String(r.datos.id_mina), idAcopio: "" }));
    } else {
      setFormulario((anterior) => ({ ...anterior, idAcopio: String(r.datos.id_acopio) }));
    }
    cerrarOrigen();
  };

  // Leyes del oro (módulo Leyes): al elegir una, el precio unitario sale solo (el precio de la ley está en COP por gramo).
  // La lista termina con la opción de agregar una nueva.
  const { lista: leyesApi, recargar: recargarLeyes } = useListaApi("/catalogos/leyes");
  const leyesDisponibles = leyesApi.filter(
    (l) => l.estado === "ACTIVO" || String(l.id_ley) === String(formulario.idLey)
  );
  const leyElegida = leyesApi.find((l) => String(l.id_ley) === String(formulario.idLey));
  // Tasa de cambio: solo existe en dólares. Se trae sola (TRM de la fecha de la compra) mientras la persona no la escriba a mano;
  // al editar se respeta la guardada. Si no se puede traer, se escribe a mano.
  const tasaManual = useRef(Boolean(compraInicial?.tasaCambio));
  const [infoTasa, setInfoTasa] = useState({ estado: "", texto: "" });
  // Si la persona escribió el precio a mano, ya no se pisa al cambiar la moneda o la tasa (al editar, se respeta el guardado).
  const precioManual = useRef(Boolean(compraInicial));
  const [agregandoLey, setAgregandoLey] = useState(false);
  const [nombreLey, setNombreLey] = useState("");
  const [precioLey, setPrecioLey] = useState("");
  const [errorLey, setErrorLey] = useState("");

  /** Precio unitario de la ley en la moneda de la compra ("" si no se puede calcular todavía). */
  const precioDeLey = (ley, moneda, tasaCambio) => {
    if (!ley || ley.precio_unitario === null || ley.precio_unitario === undefined) return "";
    if (moneda !== "USD") return String(ley.precio_unitario);
    const tasa = Number(tasaCambio);
    return tasa > 0 ? String(Number((ley.precio_unitario / tasa).toFixed(6))) : "";
  };

  const cambiarLey = (valor) => {
    if (valor === AGREGAR) {
      setAgregandoLey(true);
      setNombreLey("");
      setPrecioLey("");
      setErrorLey("");
      return;
    }
    elegirLey(valor, leyesApi.find((l) => String(l.id_ley) === valor));
  };

  /** Deja elegida la ley y trae su precio unitario (la regalía y el total se recalculan solos). */
  const elegirLey = (valor, ley) => {
    precioManual.current = false;
    setErrores((prev) => ({ ...prev, idLey: undefined, precioUnitario: undefined }));
    setFormulario((anterior) => {
      const precio = valor ? precioDeLey(ley, anterior.moneda, anterior.tasaCambio) : anterior.precioUnitario;
      return { ...anterior, idLey: valor, precioUnitario: precio };
    });
  };

  const cerrarLey = () => {
    setAgregandoLey(false);
    setNombreLey("");
    setPrecioLey("");
    setErrorLey("");
  };

  // La ley nueva se guarda en la base de datos (módulo Leyes) y queda elegida con su precio.
  const confirmarLey = async () => {
    if (!(Number(precioLey) > 0)) {
      setErrorLey("Ingresa el precio unitario de la ley (mayor a 0)");
      return;
    }
    const r = await crearLeyDesdeCompra({ nombre: nombreLey, precio_unitario: precioLey });
    if (!r.ok) {
      setErrorLey(r.error);
      return;
    }
    await recargarLeyes();
    elegirLey(String(r.datos.id_ley), r.datos);
    cerrarLey();
  };

  useEffect(() => {
    if (formulario.moneda !== "USD") {
      setInfoTasa({ estado: "", texto: "" });
      return undefined;
    }
    if (tasaManual.current) return undefined;
    let vigente = true;
    setInfoTasa({ estado: "cargando", texto: "Consultando la tasa de cambio..." });
    intentar(api.get(`/catalogos/tasa-cambio${formulario.fechaCompra ? `?fecha=${formulario.fechaCompra}` : ""}`)).then((r) => {
      if (!vigente || tasaManual.current) return;
      if (!r.ok) {
        setInfoTasa({ estado: "error", texto: "No se pudo traer la tasa automáticamente. Escríbela a mano." });
        return;
      }
      setInfoTasa({ estado: "ok", texto: `${r.datos.fuente}, vigente para el ${r.datos.fecha}.` });
      setErrores((prev) => ({ ...prev, tasaCambio: undefined }));
      setFormulario((anterior) => {
        const siguiente = { ...anterior, tasaCambio: String(r.datos.valor) };
        // Con una ley elegida, el precio en dólares sigue a la tasa.
        if (siguiente.idLey && !precioManual.current) {
          const ley = leyesApi.find((l) => String(l.id_ley) === String(siguiente.idLey));
          if (ley && ley.precio_unitario !== null) siguiente.precioUnitario = precioDeLey(ley, "USD", siguiente.tasaCambio);
        }
        return siguiente;
      });
    });
    return () => {
      vigente = false;
    };
  }, [formulario.moneda, formulario.fechaCompra]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Vuelve a la tasa automática después de haberla escrito a mano. */
  const usarTasaAutomatica = () => {
    tasaManual.current = false;
    setFormulario((anterior) => ({ ...anterior, tasaCambio: "" }));
    setInfoTasa({ estado: "cargando", texto: "Consultando la tasa de cambio..." });
    intentar(api.get(`/catalogos/tasa-cambio${formulario.fechaCompra ? `?fecha=${formulario.fechaCompra}` : ""}`)).then((r) => {
      if (tasaManual.current) return;
      if (!r.ok) {
        setInfoTasa({ estado: "error", texto: "No se pudo traer la tasa automáticamente. Escríbela a mano." });
        return;
      }
      setInfoTasa({ estado: "ok", texto: `${r.datos.fuente}, vigente para el ${r.datos.fecha}.` });
      setFormulario((anterior) => {
        const siguiente = { ...anterior, tasaCambio: String(r.datos.valor) };
        if (siguiente.idLey && !precioManual.current) {
          const ley = leyesApi.find((l) => String(l.id_ley) === String(siguiente.idLey));
          if (ley && ley.precio_unitario !== null) siguiente.precioUnitario = precioDeLey(ley, "USD", siguiente.tasaCambio);
        }
        return siguiente;
      });
    });
  };

  // Proveedores registrados en el módulo de proveedores (solo activos; se conserva el actual al editar).
  const { lista: proveedores } = useListaApi("/proveedores");
  const proveedoresDisponibles = proveedores.filter(
    (p) => p.estado === "ACTIVO" || String(p.id_proveedor) === String(compraInicial?.idProveedor)
  );

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    // El error que dejó el guardado o el servidor se quita al modificar el campo; desde ahí manda la validación en vivo.
    setErrores((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));

    setFormulario((anterior) => {
      const siguiente = { ...anterior, [name]: value };
      if (name === "precioUnitario") precioManual.current = true;
      if (name === "tasaCambio") tasaManual.current = true; // la tasa escrita a mano ya no se pisa con la automática
      // Con una ley elegida, el precio sigue a la moneda y a la tasa de cambio (el de la ley está en COP).
      if ((name === "moneda" || name === "tasaCambio") && siguiente.idLey && !precioManual.current) {
        const ley = leyesApi.find((l) => String(l.id_ley) === String(siguiente.idLey));
        if (ley && ley.precio_unitario !== null) {
          siguiente.precioUnitario = precioDeLey(ley, siguiente.moneda, siguiente.tasaCambio);
        }
      }
      return siguiente;
    });
  };

  // Documentos que este proveedor ya cargó en compras anteriores (se ofrecen para traerlos sin volver a subirlos).
  const [sugeridos, setSugeridos] = useState({});
  useEffect(() => {
    let vigente = true;
    setSugeridos({});
    if (!formulario.idProveedor) return undefined;
    reutilizablesDe("compra", formulario.idProveedor).then((r) => {
      if (vigente && r.ok) setSugeridos(Object.fromEntries(r.datos.map((d) => [d.tipo, d])));
    });
    return () => {
      vigente = false;
    };
  }, [formulario.idProveedor]);

  const usarAnterior = (campo, doc) => {
    setErrores((prev) => ({ ...prev, [campo]: undefined }));
    setFormulario((anterior) => ({ ...anterior, [campo]: { ...doc, reutilizado: true } }));
  };

  const manejarArchivo = (e) => {
    const { name } = e.target;
    // Solo PDF, que no esté vacío y de máximo 5 MB.
    const { archivo, error } = archivoElegido(e);
    setErrores((prev) => ({ ...prev, [name]: error || undefined }));

    setFormulario((anterior) => ({
      ...anterior,
      [name]: archivo,
    }));
  };

  const calcularTotal = () => {
    const peso = Number(formulario.peso) || 0;
    const precio = Number(formulario.precioUnitario) || 0;
    const regalias = Number(formulario.valorRegalias) || 0;

    return peso * precio + regalias;
  };

  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  // Las mismas reglas sirven para validar en vivo (mientras se escribe) y al guardar.
  const calcularErrores = (v) => {
    // La fecha de compra no puede ser posterior a hoy; al editar solo se revisa si se cambió.
    const e = validarFormulario(v, {
      ...REGLAS_COMPRA,
      fechaCompra: { ...REGLAS_COMPRA.fechaCompra, valorOriginal: compraInicial?.fechaCompra },
    });
    // En dólares la tasa de cambio es obligatoria.
    if (v.moneda === "USD" && !(Number(v.tasaCambio) > 0)) {
      e.tasaCambio = "Ingrese la tasa de cambio para convertir los dólares";
    }
    if (v.valorRegalias !== "" && Number(v.valorRegalias) < 0) {
      e.valorRegalias = "No puede ser negativo";
    }
    return e;
  };
  const vivo = useErroresVivo(formulario, calcularErrores);
  // Lo que se pinta: lo que dejó el guardado/servidor y, si no hay, lo que dice la validación en vivo.
  const ver = { ...vivo.errores };
  Object.entries(errores).forEach(([campo, mensaje]) => {
    if (mensaje) ver[campo] = mensaje; // un valor vacío significa "sin error": deja pasar lo de la validación en vivo
  });
  // El proveedor es un buscador: mientras se escribe para buscar no se marca error (solo al guardar).
  const alCambiarVivo = (e) => {
    if (e?.target?.name === "idProveedor") return;
    vivo.alCambiar(e);
  };

  const enviarFormulario = async (e) => {
    e.preventDefault();
    if (enviando) return;

    const nuevosErrores = vivo.validar();
    if (!formulario.certificadoOrigen) nuevosErrores.certificadoOrigen = "Campo obligatorio";
    if (!formulario.resultadoLaboratorio) nuevosErrores.resultadoLaboratorio = "Campo obligatorio";
    if (!formulario.factura) nuevosErrores.factura = "Campo obligatorio";
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    // onSubmit guarda en la base de datos y devuelve { ok, error, campo }: si falló, el mensaje se muestra junto al
    // campo que corresponde o, si no hay campo, sobre los botones.
    setEnviando(true);
    const r = await onSubmit({
      ...formulario,
      // Solo los documentos recién elegidos (los ya guardados no se vuelven a subir).
      // Los traídos de una compra anterior del mismo proveedor viajan como { tipo, desde } (el servidor guarda una copia).
      archivos: [
        ["CERTIFICADO_ORIGEN", formulario.certificadoOrigen],
        ["RESULTADO_LABORATORIO", formulario.resultadoLaboratorio],
        ["FACTURA", formulario.factura],
      ]
        .filter(([, archivo]) => archivo instanceof Blob || (archivo && archivo.reutilizado))
        .map(([tipo, archivo]) => (archivo instanceof Blob ? { tipo, archivo } : { tipo, desde: archivo.id_documento })),
    });
    setEnviando(false);
    if (r && r.ok === false) {
      setErrores({ [CAMPO_FORMULARIO[r.campo] || "general"]: r.error });
    }
  };

  return (
    <form
      className="compra-form"
      onSubmit={enviarFormulario}
      onChange={alCambiarVivo}
      onBlur={alCambiarVivo}
    >
      {/* INFORMACIÓN GENERAL */}
      <div className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Información de la compra</h2>

          <p>
            Datos generales de la compra
          </p>
        </div>

        <div className="form-grid">

          {/* FECHA */}
          <div className="form-campo">
            <label>
              Fecha de compra
            </label>

            <input
              type="date"
              name="fechaCompra"
              max={maxFecha(compraInicial?.fechaCompra)}
              value={formulario.fechaCompra}
              onChange={manejarCambio}
              required
            />
            {ver.fechaCompra && <span className="err">{ver.fechaCompra}</span>}
          </div>

          {/* PROVEEDOR */}
          <div className="form-campo">
            <label>
              Proveedor asociado
            </label>

            <SelectorBuscable
              id="idProveedor"
              name="idProveedor"
              opciones={proveedoresDisponibles.map((p) => ({
                valor: p.id_proveedor,
                titulo: p.razon_social,
                documento: p.numero_documento,
                tipoDocumento: p.tipo_documento,
              }))}
              value={String(formulario.idProveedor || "")}
              onChange={(valor) => manejarCambio({ target: { name: "idProveedor", value: valor } })}
              placeholder="Escribe el NIT, la cédula o el nombre del proveedor"
              textoVacio="Ningún proveedor coincide con lo escrito"
              required
            />
            {ver.idProveedor && <span className="err">{ver.idProveedor}</span>}
          </div>

          {/* DEPARTAMENTO (dónde se hace la compra) */}
          <div className="form-campo">
            <label>
              Departamento
            </label>

            <select
              name="departamento"
              value={formulario.departamento}
              onChange={(e) => cambiarDepartamento(e.target.value)}
            >
              <option value="">
                Seleccionar departamento
              </option>

              {departamentosOpciones.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {ver.departamento && <span className="err">{ver.departamento}</span>}
          </div>

          {/* MINA */}
          <div className="form-campo">
            <label>
              Mina de origen
            </label>

            <select
              name="idMina"
              value={idMinaElegida}
              onChange={(e) => cambiarMina(e.target.value)}
              required
            >
              <option value="">
                Seleccionar mina
              </option>

              {minasDisponibles.map((m) => (
                <option key={m.id_mina} value={m.id_mina}>
                  {m.nombre}
                  {m.departamento ? ` — ${m.departamento}` : ""}
                </option>
              ))}
              <option value={AGREGAR}>+ Agregar mina</option>
            </select>
          </div>

          {/* ACOPIO (solo los de la mina seleccionada) */}
          <div className="form-campo">
            <label>
              Acopio
            </label>

            <select
              name="idAcopio"
              value={formulario.idAcopio}
              onChange={(e) => cambiarAcopio(e.target.value)}
              disabled={!idMinaElegida}
              required
            >
              <option value="">
                {idMinaElegida ? "Seleccionar acopio" : "Primero selecciona la mina"}
              </option>

              {acopiosDisponibles.map((a) => (
                <option key={a.id_acopio} value={a.id_acopio}>
                  {a.nombre}
                </option>
              ))}
              {idMinaElegida && <option value={AGREGAR}>+ Agregar acopio</option>}
            </select>
            {ver.idAcopio && <span className="err">{ver.idAcopio}</span>}
          </div>

          {/* MONEDA */}
          <div className="form-campo">
            <label>
              Moneda
            </label>

            <select
              name="moneda"
              value={formulario.moneda}
              onChange={manejarCambio}
              required
            >
              <option value="COP">
                COP
              </option>

              <option value="USD">
                USD
              </option>
            </select>
          </div>

          {/* TASA DE CAMBIO (solo en dólares; sale sola según la fecha de la compra) */}
          {formulario.moneda === "USD" && (
            <div className="form-campo">
              <label>
                Tasa de cambio (COP por dólar)
              </label>

              <MoneyInput currency={formulario.moneda}
                name="tasaCambio"
                value={formulario.tasaCambio}
                onChange={manejarCambio}
                placeholder={infoTasa.estado === "cargando" ? "Consultando..." : "Ingrese la tasa de cambio"}
                min="0"
                step="0.01"
                required
              />
              {ver.tasaCambio && <span className="err">{ver.tasaCambio}</span>}
              {infoTasa.texto && <small>{infoTasa.texto}</small>}
              {tasaManual.current && (
                <small>
                  <button type="button" className="btn-agregar-acopio" onClick={usarTasaAutomatica}>
                    Usar la tasa automática
                  </button>
                </small>
              )}
            </div>
          )}

        </div>
      </div>

      {/* DETALLE DE LA COMPRA */}
      <div className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Detalle de la compra</h2>

          <p>
            Información del insumo adquirido
          </p>
        </div>

        <div className="form-grid">

          {/* PESO */}
          <div className="form-campo">
            <label>
              Peso
            </label>

            <input
              type="number"
              name="peso"
              value={formulario.peso}
              onChange={manejarCambio}
              placeholder="Ingrese el peso"
              min="0"
              step="any"
              required
            />
            {ver.peso && <span className="err">{ver.peso}</span>}

            <small>
              Peso expresado en gramos
            </small>
          </div>

          {/* LEY (del módulo Leyes; al elegirla sale el precio unitario) */}
          <div className="form-campo">
            <label>
              Ley
            </label>

            <select
              name="idLey"
              value={formulario.idLey}
              onChange={(e) => cambiarLey(e.target.value)}
              required
            >
              <option value="">
                Seleccionar ley
              </option>

              {leyesDisponibles.map((l) => (
                <option key={l.id_ley} value={l.id_ley}>
                  {l.nombre}
                  {l.estado === "INACTIVO" ? " (inactiva)" : ""}
                </option>
              ))}
              <option value={AGREGAR}>+ Agregar ley</option>
            </select>
            {ver.idLey && <span className="err">{ver.idLey}</span>}
            {leyElegida && leyElegida.precio_unitario === null && (
              <small>Esta ley no tiene precio: asígnalo en el módulo Leyes o escribe el precio unitario.</small>
            )}
            {leyElegida && leyElegida.precio_unitario !== null && (
              <small>
                Precio de la ley {leyElegida.nombre}: {formatoValorCompra(leyElegida.precio_unitario, "COP")} por gramo (COP).
                {formulario.moneda === "USD" && !(Number(formulario.tasaCambio) > 0) && " Ingresa la tasa de cambio para verlo en dólares."}
              </small>
            )}
          </div>

          {/* PRECIO UNITARIO */}
          <div className="form-campo">
            <label>
              Precio unitario
            </label>

            <MoneyInput currency={formulario.moneda}
              name="precioUnitario"
              value={formulario.precioUnitario}
              onChange={manejarCambio}
              placeholder="Ingrese el precio unitario"
              min="0"
              step="0.01"
              required
            />
            {ver.precioUnitario && <span className="err">{ver.precioUnitario}</span>}
          </div>

          {/* REGALÍAS */}
          <div className="form-campo">
            <label>
              Valor de regalías
            </label>

            <MoneyInput currency={formulario.moneda}
              name="valorRegalias"
              value={formulario.valorRegalias}
              onChange={manejarCambio}
              placeholder="Ingrese el valor de regalías"
              min="0"
              step="0.01"
            />
            <small>Se escribe a mano. Va incluido en el valor total (peso × precio unitario + regalías).</small>
            {ver.valorRegalias && <span className="err">{ver.valorRegalias}</span>}
          </div>

          {/* TOTAL */}
          <div className="form-campo">
            <label>
              Valor total
            </label>

            <div className="valor-total">
              {new Intl.NumberFormat("es-CO", {
                style: "currency",
                currency: formulario.moneda,
              }).format(calcularTotal())}
            </div>
          </div>

        </div>
      </div>

      {/* DOCUMENTOS */}
      <div className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Documentos de la compra</h2>
          <p>Adjunta los documentos requeridos. El botón abre la biblioteca de archivos.</p>
        </div>

        <div className="documentos-unificados-grid">
          <DocumentoAdjunto
            titulo="Certificado de origen"
            name="certificadoOrigen"
            value={formulario.certificadoOrigen}
            sugerido={sugeridos.CERTIFICADO_ORIGEN}
            onUsarSugerido={(doc) => usarAnterior("certificadoOrigen", doc)}
            onChange={manejarArchivo}
            error={ver.certificadoOrigen}
          />

          <DocumentoAdjunto
            titulo="Resultado de laboratorio"
            name="resultadoLaboratorio"
            value={formulario.resultadoLaboratorio}
            sugerido={sugeridos.RESULTADO_LABORATORIO}
            onUsarSugerido={(doc) => usarAnterior("resultadoLaboratorio", doc)}
            onChange={manejarArchivo}
            error={ver.resultadoLaboratorio}
          />

          <DocumentoAdjunto
            titulo="Factura"
            name="factura"
            value={formulario.factura}
            sugerido={sugeridos.FACTURA}
            onUsarSugerido={(doc) => usarAnterior("factura", doc)}
            onChange={manejarArchivo}
            error={ver.factura}
          />
        </div>
      </div>

      {/* BOTONES */}
      {ver.general && <span className="err">{ver.general}</span>}
      {ver.estado && <span className="err">{ver.estado}</span>}

      <div className="form-acciones">

        <button
          type="button"
          className="btn-cancelar-compra"
          onClick={onCancel}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className="btn-guardar-compra"
          disabled={enviando}
        >
          {enviando
            ? "Guardando..."
            : compraInicial
            ? "Actualizar compra"
            : "Registrar compra"}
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
                      : `Escribe el nombre del nuevo acopio de ${minaElegida ? minaElegida.nombre : "la mina"}.`}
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

      {agregandoLey &&
        createPortal(
          <div className="venta-modal-backdrop" role="presentation" onMouseDown={cerrarLey}>
            <div
              className="venta-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-ley-titulo"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="venta-modal-header">
                <div>
                  <h3 id="modal-ley-titulo">Agregar ley</h3>
                  <p>Escribe la ley y su precio unitario (COP por gramo).</p>
                </div>
                <button type="button" className="venta-modal-cerrar" onClick={cerrarLey} aria-label="Cerrar">×</button>
              </div>
              <input
                type="text"
                autoFocus
                value={nombreLey}
                onChange={(e) => {
                  setNombreLey(e.target.value);
                  setErrorLey("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    confirmarLey();
                  }
                  if (e.key === "Escape") cerrarLey();
                }}
                placeholder="Ej. 24k"
                maxLength={50}
              />
              <MoneyInput
                currency="COP"
                value={precioLey}
                onChange={(e) => {
                  setPrecioLey(e.target.value);
                  setErrorLey("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    confirmarLey();
                  }
                  if (e.key === "Escape") cerrarLey();
                }}
                placeholder="Precio unitario (COP por gramo)"
              />
              {errorLey && <span className="err">{errorLey}</span>}
              <div className="venta-modal-acciones">
                <button type="button" className="btn-cancelar-venta" onClick={cerrarLey}>Cancelar</button>
                <button type="button" className="btn-guardar-venta" onClick={confirmarLey}>Agregar ley</button>
              </div>
            </div>
          </div>,
          document.body
        )}

    </form>
  );
};

export default CompraForm;