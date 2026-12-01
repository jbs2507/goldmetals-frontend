import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import EmpleadoFiltros from "@/features/empleados/components/EmpleadoFiltros.jsx";
import BotonEliminar from "@/shared/components/BotonEliminar.jsx";
import { etiquetaTipoDocumento } from "@/shared/utils/tiposDocumento.js";
import { formatearFecha } from "@/shared/utils/fechas.js";
import RevincularEmpleado from "@/features/empleados/components/RevincularEmpleado.jsx";
import DarAccesoEmpleado from "@/shared/components/DarAccesoEmpleado.jsx";
import QuitarAccesoEmpleado from "@/features/empleados/components/QuitarAccesoEmpleado.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import { usePermisos } from "@/shared/hooks/usePermisos.js";
import Tabla, { BotonIcono, Doble, InterruptorEstado } from "@/shared/components/Tabla.jsx";
import { ultimaRespuesta } from "@/shared/services/api.js";
import { useRefrescoEnVivo } from "@/shared/hooks/useRefrescoEnVivo.js";
import {
  actualizarEmpleado,
  cambiarEstadoEmpleado,
  darAccesoEmpleado,
  eliminarEmpleado as eliminarEmpleadoApi,
  listarEmpleados,
  quitarAccesoEmpleado,
  reenviarCodigoEmpleado,
} from "@/features/empleados/services/empleados.js";

export default function Empleados() {
  const navigate = useNavigate();
  const location = useLocation();
  const { puede } = usePermisos();

  // Aviso arriba de la lista (cómo quedó el envío del código de confirmación). Llega al registrar un empleado con acceso.
  const [aviso, setAviso] = useState(location.state?.aviso || null);
  useEffect(() => {
    if (location.state?.aviso) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dos listas, como en Insumos: los empleados normales y los que tienen acceso al sistema (con usuario).
  // La pestaña vive en la dirección (?tipo=acceso) para que no se pierda al abrir la ventana de registro.
  const [params, setParams] = useSearchParams();
  const tipo = params.get("tipo") === "acceso" ? "ACCESO" : "NORMAL";
  const cambiarTipo = (nuevo) => {
    setParams(nuevo === "ACCESO" ? { tipo: "acceso" } : {}, { replace: true });
    setBusqueda("");
    setEstado("TODOS");
  };

  // Los empleados se leen de la API (base de datos).
  // Si ya se habían cargado antes, se muestran al instante y se actualizan por detrás.
  const previos = ultimaRespuesta("/empleados");
  const [empleados, setEmpleados] = useState(previos || []);
  const [cargando, setCargando] = useState(!previos);
  const [errorCarga, setErrorCarga] = useState("");

  const recargar = useCallback(async () => {
    const r = await listarEmpleados();
    if (r.ok) {
      setEmpleados(r.datos);
      setErrorCarga("");
    } else {
      setErrorCarga(r.error);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  // Si hay empleados que aún no confirman su correo, la lista se actualiza sola: así, cuando uno escribe su código
  // (en otra pestaña o dispositivo), aquí deja de salir «Correo sin confirmar» sin tener que recargar la web.
  useRefrescoEnVivo(recargar, { activo: empleados.some((e) => e.correo_pendiente) });

  // Cuando algo sale mal se avisa con el mensaje que da el servidor; si salió bien se vuelve a leer la lista.
  const conAviso = async (promesa) => {
    const r = await promesa;
    if (!r.ok) alert(r.error);
    recargar();
  };

  const eliminarEmpleado = (id) => conAviso(eliminarEmpleadoApi(id));

  // El empleado con acceso que no recibió (o perdió) el código de su correo: el administrador se lo reenvía.
  const reenviarCodigo = async (e) => {
    const r = await reenviarCodigoEmpleado(e.id_empleado);
    if (!r.ok) return setAviso({ tipo: "alerta", texto: r.error });
    setAviso({ tipo: r.datos.enviado ? "ok" : "alerta", texto: r.datos.mensaje });
  };

  // Le da acceso al sistema a un empleado normal: se le crea su usuario y se le envía el código de confirmación. Devuelve el resultado para que
  // la ventana muestre el error junto al campo (si falló) o se cierre. Si salió bien, el empleado pasa a la pestaña «con acceso».
  const darAcceso = async (e, datos) => {
    const r = await darAccesoEmpleado(e.id_empleado, datos);
    if (!r.ok) return r;
    setAviso(
      r.datos.codigo_enviado
        ? { tipo: "ok", texto: `${e.nombre_completo} ya tiene acceso al sistema. Le enviamos un código de confirmación a ${r.datos.correo}: su usuario se activa cuando lo escriba.` }
        : { tipo: "alerta", texto: `${e.nombre_completo} ya tiene acceso, pero no se pudo enviar el código a ${r.datos.correo}. Usa «Reenviar código» en su fila cuando el correo esté disponible.` }
    );
    cambiarTipo("ACCESO");
    recargar();
    return r;
  };

  // Le quita el acceso al sistema: su usuario se elimina y el empleado pasa a la pestaña de empleados normales. Devuelve el resultado
  // para que la ventana muestre el error si falló.
  const quitarAcceso = async (e) => {
    const r = await quitarAccesoEmpleado(e.id_empleado);
    if (!r.ok) return r;
    setAviso({ tipo: "ok", texto: `${e.nombre_completo} ya no tiene acceso al sistema: su usuario se eliminó y pasó a la lista de empleados.` });
    cambiarTipo("NORMAL");
    recargar();
    return r;
  };

  // Un empleado desvinculado vuelve a estar activo con su nueva fecha de ingreso.
  const revincularEmpleado = (id, fecha) =>
    conAviso(actualizarEmpleado(id, { estado: "ACTIVO", fecha_ingreso: fecha, fecha_finalizacion: null }));

  // Interruptor de estado. Inactivar es una AUSENCIA TEMPORAL (vacaciones, licencia...): el empleado sigue vinculado, no se le registra
  // fecha de finalización ni se pide fecha al reactivarlo. Si tiene acceso, su usuario queda inactivo (no puede entrar) y se reactiva con él.
  // Para registrar que ya no labora se usa la fecha de finalización (al editarlo) y luego «Revincular» si regresa.
  const cambiarEstado = async (id) => {
    const e = empleados.find((x) => x.id_empleado === id);
    if (!e) return;
    const activar = e.estado !== "ACTIVO";
    if (activar && e.fecha_finalizacion) {
      return setAviso({ tipo: "alerta", texto: `${e.nombre_completo} está desvinculado desde el ${formatearFecha(e.fecha_finalizacion)}. Para que vuelva a trabajar usa «Revincular» en su fila.` });
    }
    const r = await cambiarEstadoEmpleado(id, activar ? "ACTIVO" : "INACTIVO");
    if (!r.ok) setAviso({ tipo: "alerta", texto: r.error });
    else if (activar) {
      setAviso({
        tipo: "ok",
        texto: `${e.nombre_completo} quedó activo de nuevo.` +
          (e.con_acceso ? (e.correo_pendiente ? " Su usuario sigue inactivo hasta que confirme su correo con el código." : " Su usuario también quedó activo.") : ""),
      });
    } else {
      setAviso({
        tipo: "ok",
        texto: `${e.nombre_completo} quedó inactivo por ausencia temporal (por ejemplo, vacaciones): sigue vinculado y no se le registró fecha de finalización.` +
          (e.con_acceso ? " Su usuario también quedó inactivo: no puede iniciar sesión hasta que lo actives." : ""),
      });
    }
    recargar();
  };
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");

  const delTipo = masRecientesPrimero(empleados, "id_empleado").filter((e) => (tipo === "ACCESO" ? e.con_acceso : !e.con_acceso));

  const empleadosFiltrados = delTipo.filter((empleado) => {
    const texto = busqueda.toLowerCase().trim();

    const coincideBusqueda =
      empleado.nombre_completo.toLowerCase().includes(texto) ||
      (empleado.numero_documento || "").toLowerCase().includes(texto) ||
      (empleado.telefono || "").toLowerCase().includes(texto) ||
      (empleado.cargo || "").toLowerCase().includes(texto) ||
      (empleado.correo || "").toLowerCase().includes(texto);

    const coincideEstado =
      estado === "TODOS" || empleado.estado === estado;

    return coincideBusqueda && coincideEstado;
  });

  const activos = delTipo.filter(
    (empleado) => empleado.estado === "ACTIVO"
  ).length;

  const inactivos = delTipo.filter(
    (empleado) => empleado.estado === "INACTIVO"
  ).length;

  const pag = usePaginacion(empleadosFiltrados);

  return (
    <div className="empleados-page">

      {/* ENCABEZADO */}
      <div className="empleados-header">
        <div>
          <h1>Empleados</h1>
        </div>

        {(tipo !== "ACCESO" || puede("crear", "usuarios")) && <Permiso accion="crear"><button
          type="button"
          className="btn-registrar-empleado"
          onClick={() => navigate(tipo === "ACCESO" ? "/empleados/registrar?tipo=acceso" : "/empleados/registrar")}
        >
          {tipo === "ACCESO" ? "+ Registrar empleado con acceso" : "+ Registrar empleado"}
        </button></Permiso>}
      </div>

      {aviso && (
        <div className={aviso.tipo === "ok" ? "ok-msg aviso-cerrable" : "aviso-alerta aviso-cerrable"} role="status">
          <span>{aviso.texto}</span>
          <button type="button" onClick={() => setAviso(null)} aria-label="Cerrar aviso">×</button>
        </div>
      )}

      {/* FILTROS */}
      <EmpleadoFiltros
        busqueda={busqueda}
        setBusqueda={setBusqueda}
        estado={estado}
        setEstado={setEstado}
      />

      <p className="nota-insumo-automatico">
        El interruptor de estado es para ausencias temporales (vacaciones, licencias): el empleado queda inactivo pero sigue vinculado.
        Para registrar que ya no labora, edítalo y escribe su fecha de finalización; si regresa, usa «Revincular».
      </p>

      {tipo === "ACCESO" && (
        <p className="nota-insumo-automatico">
          Estos empleados inician sesión en el sistema: al registrarlos se crea automáticamente su usuario
          (con el rol de su cargo), que también aparece en Usuarios. Antes de poder entrar, el empleado confirma su correo con un código de
          6 dígitos que le llega al registrarlo y en esa misma pantalla crea su propia contraseña (tú no la defines); mientras tanto su usuario está inactivo. Si inactivas o eliminas al empleado, su usuario también (usuario y empleado van ligados: lo que cambies en uno se refleja en el otro). Con el botón «Quitar acceso al sistema» de su fila le quitas el acceso sin borrarlo: su usuario se elimina y pasa a la lista de empleados.
        </p>
      )}

      {tipo !== "ACCESO" && puede("crear", "usuarios") && (
        <p className="nota-insumo-automatico">
          ¿Un empleado necesita iniciar sesión? Usa el botón «Dar acceso al sistema» de su fila: se le crea su usuario, se le envía un código para
          confirmar su correo y pasa a la lista «Empleados con acceso al sistema».
        </p>
      )}

      <div className="insumos-tabs" role="tablist" aria-label="Tipo de empleado">
        <button
          type="button"
          className={`insumo-tab ${tipo === "NORMAL" ? "active" : ""}`}
          onClick={() => cambiarTipo("NORMAL")}
          role="tab"
          aria-selected={tipo === "NORMAL"}
        >
          Empleados
        </button>
        <button
          type="button"
          className={`insumo-tab ${tipo === "ACCESO" ? "active" : ""}`}
          onClick={() => cambiarTipo("ACCESO")}
          role="tab"
          aria-selected={tipo === "ACCESO"}
        >
          Empleados con acceso al sistema
        </button>
      </div>

      {/* RESUMEN */}
      <Permiso dato="estadisticas"><div className="empleados-resumen">

        <div className="resumen-empleado-item">
          <span>Total empleados</span>
          <strong>{delTipo.length}</strong>
        </div>

        <div className="resumen-empleado-item">
          <span>Empleados activos</span>
          <strong>{activos}</strong>
        </div>

        <div className="resumen-empleado-item">
          <span>Empleados inactivos</span>
          <strong>{inactivos}</strong>
        </div>

      </div></Permiso>

      {/* LISTA */}
      <div className="empleados-lista">

        <BarraListado pag={pag} archivo={tipo === "ACCESO" ? "empleados_con_acceso" : "empleados"} />

        <Tabla
          filas={pag.items}
          clave={(e) => e.id_empleado}
          vacio={
            cargando ? (
              <div className="sin-empleados"><h3>Cargando empleados...</h3></div>
            ) : errorCarga ? (
              <div className="sin-empleados"><h3>No se pudieron cargar los empleados</h3><p>{errorCarga}</p></div>
            ) : (
              <div className="sin-empleados">
                <h3>{tipo === "ACCESO" ? "No hay empleados con acceso al sistema" : "No se encontraron empleados"}</h3>
                <p>
                  {tipo === "ACCESO" && !empleados.some((e) => e.con_acceso)
                    ? "Registra uno para que pueda iniciar sesión como contador, abogado o subadministrador."
                    : "Intenta cambiar los criterios de búsqueda."}
                </p>
              </div>
            )
          }
          columnas={[
            {
              titulo: "Empleado",
              render: (e) => (
                <>
                  <Doble principal={e.nombre_completo} secundario={e.cargo || "Sin cargo"} />
                  {e.correo_pendiente && (
                    <span className="etiqueta-pendiente" title="Todavía no escribió el código que se le envió: su usuario sigue inactivo">
                      Correo sin confirmar
                    </span>
                  )}
                </>
              ),
            },
            {
              titulo: "Documento",
              sinSalto: true,
              render: (e) => (
                <Doble
                  principal={e.numero_documento || "No registrado"}
                  secundario={etiquetaTipoDocumento(e.tipo_documento)}
                />
              ),
            },
            {
              titulo: "Contacto",
              render: (e) => <Doble principal={e.telefono || "No registrado"} secundario={e.correo || "Sin correo"} />,
            },
          ]}
          interruptor={{
            render: (e) => (
              <InterruptorEstado
                activo={e.estado === "ACTIVO"}
                nombre={e.nombre_completo}
                onCambiar={() => cambiarEstado(e.id_empleado)}
              />
            ),
          }}
          acciones={(e) => (
            <>
              <BotonIcono
                icono="ver"
                titulo="Consultar"
                onClick={() => navigate(`/empleados/consultar/${e.id_empleado}`)}
              />
              <Permiso accion="editar">
                <BotonIcono
                  icono="editar"
                  titulo="Editar"
                  tono="dorado"
                  onClick={() => navigate(`/empleados/editar/${e.id_empleado}`)}
                />
              </Permiso>
              {!e.con_acceso && e.estado === "ACTIVO" && puede("crear", "usuarios") && (
                <Permiso accion="editar">
                  <DarAccesoEmpleado empleado={e} onConfirmar={(datos) => darAcceso(e, datos)} />
                </Permiso>
              )}
              {e.con_acceso && puede("eliminar", "usuarios") && (
                <Permiso accion="editar">
                  <QuitarAccesoEmpleado empleado={e} onConfirmar={() => quitarAcceso(e)} />
                </Permiso>
              )}
              {e.correo_pendiente && puede("editar", "usuarios") && (
                <Permiso accion="editar">
                  <BotonIcono
                    icono="correo"
                    titulo="Reenviar código de confirmación"
                    tono="dorado"
                    onClick={() => reenviarCodigo(e)}
                  />
                </Permiso>
              )}
              {e.estado === "INACTIVO" && e.fecha_finalizacion && (
                <RevincularEmpleado
                  icono
                  empleado={e}
                  onConfirmar={(fecha) => revincularEmpleado(e.id_empleado, fecha)}
                />
              )}
              <BotonEliminar
                icono
                entidad={e.con_acceso ? "empleado con acceso (y su usuario)" : "empleado"}
                nombre={e.nombre_completo}
                onConfirmar={() => eliminarEmpleado(e.id_empleado)}
              />
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
}