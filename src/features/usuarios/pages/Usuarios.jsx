import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import BotonEliminar from "@/shared/components/BotonEliminar.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import Tabla, { BotonIcono, Doble, InterruptorEstado } from "@/shared/components/Tabla.jsx";
import ConfirmarCorreoUsuario from "@/features/usuarios/components/ConfirmarCorreoUsuario.jsx";
import { actualizarUsuario, confirmarCorreoUsuario, eliminarUsuario as eliminarUsuarioGuardado, listarUsuarios } from "@/shared/services/auth.js";
import { ultimaRespuesta } from "@/shared/services/api.js";
import { useRefrescoEnVivo } from "@/shared/hooks/useRefrescoEnVivo.js";

export default function Usuarios() {
  const navigate = useNavigate();

  // Los usuarios se leen de la API (base de datos).
  // Si ya se habían cargado antes, se muestran al instante y se actualizan por detrás.
  const previos = ultimaRespuesta("/usuarios");
  const [usuarios, setUsuarios] = useState(previos || []);
  const [cargando, setCargando] = useState(!previos);
  const [errorCarga, setErrorCarga] = useState("");

  const recargar = useCallback(async () => {
    const r = await listarUsuarios();
    if (r.ok) {
      setUsuarios(r.datos);
      setErrorCarga("");
    } else {
      setErrorCarga(r.error);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  // Mientras haya usuarios sin confirmar su correo, la lista se actualiza sola (cuando uno escribe su código pasa a activo).
  useRefrescoEnVivo(recargar, { activo: usuarios.some((u) => u.correo_pendiente) });

  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");

  const eliminarUsuario = async (id) => {
    const r = await eliminarUsuarioGuardado(id);
    if (!r.ok) {
      setAviso({ tipo: "alerta", texto: r.error });
      return;
    }
    recargar();
  };

  // Aviso arriba de la lista (resultado de confirmar un correo a mano).
  const [aviso, setAviso] = useState(null);

  // El administrador confirma el correo sin código (por ejemplo, si el usuario no puede abrir su bandeja): queda confirmado y activo.
  const confirmarCorreo = async (usuario) => {
    const r = await confirmarCorreoUsuario(usuario.id_usuario);
    setAviso(r.ok ? { tipo: "ok", texto: r.datos.mensaje } : { tipo: "alerta", texto: r.error });
    recargar();
  };

  // Cambia el estado del usuario. Si el usuario es un empleado, su empleado queda con el mismo estado (van ligados). Inactivar es una
  // ausencia temporal: no desvincula al empleado. El resultado se muestra en un aviso que se queda hasta cerrarlo.
  const cambiarEstado = async (usuario) => {
    const activar = usuario.estado !== "ACTIVO";
    const r = await actualizarUsuario(usuario.id_usuario, { estado: activar ? "ACTIVO" : "INACTIVO" });
    if (!r.ok) {
      setAviso({ tipo: "alerta", texto: r.error });
      return;
    }
    setAviso({
      tipo: "ok",
      texto: `${usuario.nombre_completo} quedó ${activar ? "activo" : "inactivo"}.` +
        (r.datos?.empleado_vinculado
          ? activar
            ? " Su empleado también quedó activo."
            : " Su empleado también quedó inactivo por ausencia temporal (sigue vinculado, sin fecha de finalización)."
          : ""),
    });
    recargar();
  };

  const usuariosFiltrados = masRecientesPrimero(usuarios, "id_usuario").filter((usuario) => {
    const texto = busqueda.toLowerCase();

    const coincideBusqueda =
      usuario.nombre_completo
        .toLowerCase()
        .includes(texto) ||
      usuario.correo
        .toLowerCase()
        .includes(texto);

    const coincideEstado =
      estado === "TODOS" ||
      usuario.estado === estado;

    return coincideBusqueda && coincideEstado;
  });

  const totalUsuarios = usuarios.length;

  const usuariosActivos = usuarios.filter(
    (usuario) => usuario.estado === "ACTIVO"
  ).length;

  const usuariosInactivos = usuarios.filter(
    (usuario) => usuario.estado === "INACTIVO"
  ).length;

  const pag = usePaginacion(usuariosFiltrados);

  return (
    <div className="usuarios-page">

      {/* ENCABEZADO */}
      <div className="usuarios-header">

        <div>
          <h1>Usuarios</h1>
        </div>

        <Permiso accion="crear"><button
          className="btn-registrar-usuario"
          onClick={() =>
            navigate("/usuarios/registrar")
          }
        >
          + Registrar usuario
        </button></Permiso>

      </div>

      {aviso && (
        <div className={aviso.tipo === "ok" ? "ok-msg aviso-cerrable" : "aviso-alerta aviso-cerrable"} role="status">
          <span>{aviso.texto}</span>
          <button type="button" onClick={() => setAviso(null)} aria-label="Cerrar aviso">×</button>
        </div>
      )}

      {/* FILTROS */}
      <div className="usuarios-filtros">

        <div className="campo-busqueda-usuario">

          <span>⌕</span>

          <input
            type="text"
            placeholder="Buscar por nombre o correo"
            value={busqueda}
            onChange={(e) =>
              setBusqueda(e.target.value)
            }
          />

        </div>

        <select
          value={estado}
          onChange={(e) =>
            setEstado(e.target.value)
          }
        >
          <option value="TODOS">
            Todos los estados
          </option>

          <option value="ACTIVO">
            Activo
          </option>

          <option value="INACTIVO">
            Inactivo
          </option>
        </select>

      </div>

      {/* RESUMEN */}
      <div className="usuarios-resumen">

        <div className="resumen-usuario-item">
          <span>Total usuarios</span>

          <strong>
            {totalUsuarios}
          </strong>
        </div>

        <div className="resumen-usuario-item">
          <span>Activos</span>

          <strong>
            {usuariosActivos}
          </strong>
        </div>

        <div className="resumen-usuario-item">
          <span>Inactivos</span>

          <strong>
            {usuariosInactivos}
          </strong>
        </div>

      </div>

      {/* LISTA */}
      <div className="usuarios-lista">

        <BarraListado pag={pag} archivo="usuarios" />

        <Tabla
          filas={pag.items}
          clave={(u) => u.id_usuario}
          vacio={
            cargando ? (
              <div className="sin-usuarios"><h3>Cargando usuarios...</h3></div>
            ) : errorCarga ? (
              <div className="sin-usuarios"><h3>No se pudieron cargar los usuarios</h3><p>{errorCarga}</p></div>
            ) : (
              <div className="sin-usuarios">
                <h3>No se encontraron usuarios</h3>
                <p>Intenta cambiar los filtros de búsqueda.</p>
              </div>
            )
          }
          columnas={[
            { titulo: "Usuario", fuerte: true, render: (u) => u.nombre_completo },
            {
              titulo: "Correo",
              render: (u) => (
                <>
                  {u.correo}
                  {u.correo_pendiente && (
                    <span className="etiqueta-pendiente" title="Todavía no escribió el código que se le envió: no puede entrar ni activarse">
                      Correo sin confirmar
                    </span>
                  )}
                </>
              ),
            },
            { titulo: "Teléfono", sinSalto: true, render: (u) => u.telefono || "No registrado" },
          ]}
          interruptor={{
            render: (u) => (
              <InterruptorEstado
                activo={u.estado === "ACTIVO"}
                nombre={u.nombre_completo}
                deshabilitado={Boolean(u.protegido) || Boolean(u.correo_pendiente)}
                onCambiar={() => cambiarEstado(u)}
              />
            ),
          }}
          acciones={(u) => (
            <>
              <BotonIcono
                icono="ver"
                titulo="Consultar"
                onClick={() => navigate(`/usuarios/consultar/${u.id_usuario}`)}
              />
              {u.correo_pendiente && (
                <Permiso accion="editar">
                  <ConfirmarCorreoUsuario usuario={u} onConfirmar={() => confirmarCorreo(u)} />
                </Permiso>
              )}
              {/* Los usuarios con rol Administrador son de solo consulta: sin editar ni eliminar */}
              {!u.protegido && (
                <>
                  <Permiso accion="editar">
                    <BotonIcono
                      icono="editar"
                      titulo="Editar"
                      tono="dorado"
                      onClick={() => navigate(`/usuarios/editar/${u.id_usuario}`)}
                    />
                  </Permiso>
                  <BotonEliminar
                    icono
                    entidad="usuario"
                    nombre={u.nombre_completo}
                    onConfirmar={() => eliminarUsuario(u.id_usuario)}
                  />
                </>
              )}
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
}