import { usePaginacion } from "@/shared/hooks/usePaginacion.js";
import { masRecientesPrimero } from "@/shared/utils/listados.js";
import { BarraListado, Paginador } from "@/shared/components/Listado.jsx";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import BotonEliminar from "@/shared/components/BotonEliminar.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import Tabla, { BotonIcono, Doble, InterruptorEstado } from "@/shared/components/Tabla.jsx";
import { ACCIONES, MODULOS, clavePermiso, listarRoles, eliminarRolGuardado, cambiarEstadoRol } from "@/shared/services/permisos.js";
import { ultimaRespuesta } from "@/shared/services/api.js";

// Resumen de lo que puede hacer el rol, para la tarjeta del listado.
const resumenRol = (rol) => {
  const modulos = MODULOS.filter((m) => rol.permisos.includes(clavePermiso(m.id, "ver")));
  const privilegios = ACCIONES.filter((a) =>
    modulos.some((m) => rol.permisos.includes(clavePermiso(m.id, a.id)))
  );
  return { modulos, privilegios };
};

export default function Roles() {
  const navigate = useNavigate();

  // Los roles se leen de la API (base de datos).
  // Si ya se habían cargado antes, se muestran al instante y se actualizan por detrás.
  const previos = ultimaRespuesta("/roles");
  const [roles, setRoles] = useState(previos || []);
  const [cargando, setCargando] = useState(!previos);
  const [errorCarga, setErrorCarga] = useState("");
  const [busqueda, setBusqueda] = useState("");

  const recargar = useCallback(async () => {
    const r = await listarRoles();
    if (r.ok) {
      setRoles(r.datos);
      setErrorCarga("");
    } else {
      setErrorCarga(r.error);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const eliminarRol = async (id) => {
    const r = await eliminarRolGuardado(id);
    if (!r.ok) {
      alert(r.error); // por ejemplo: el rol todavía tiene usuarios asignados
      return;
    }
    recargar();
  };

  const cambiarEstado = async (id) => {
    const r = await cambiarEstadoRol(id);
    if (!r.ok) {
      alert(r.error);
      return;
    }
    setRoles((actuales) =>
      actuales.map((rol) => (rol.id_rol === id ? { ...rol, estado: r.datos.estado } : rol))
    );
  };

  const rolesActivos = roles.filter((r) => r.estado === "ACTIVO").length;
  const rolesInactivos = roles.length - rolesActivos;

  const rolesFiltrados = masRecientesPrimero(roles, "id_rol").filter((rol) => {
    const texto = busqueda.toLowerCase().trim();

    return rol.nombre.toLowerCase().includes(texto);
  });

  const pag = usePaginacion(rolesFiltrados);

  return (
    <div className="roles-page">

      {/* ENCABEZADO */}
      <div className="roles-header">
        <div>
          <h1>Roles</h1>
        </div>

        <Permiso accion="crear"><button
          type="button"
          className="btn-registrar-rol"
          onClick={() => navigate("/roles/registrar")}
        >
          + Registrar rol
        </button></Permiso>
      </div>

      {/* FILTROS */}
      <div className="roles-filtros">
        <div className="campo-busqueda-rol">
          <span>⌕</span>

          <input
            type="text"
            placeholder="Buscar por nombre"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      {/* RESUMEN */}
      <div className="roles-resumen">
        <div className="resumen-rol-item">
          <span>Total roles</span>

          <strong>
            {roles.length}
          </strong>
        </div>

        <div className="resumen-rol-item">
          <span>Activos</span>

          <strong>
            {rolesActivos}
          </strong>
        </div>

        <div className="resumen-rol-item">
          <span>Inactivos</span>

          <strong>
            {rolesInactivos}
          </strong>
        </div>
      </div>

      {/* LISTA */}
      <div className="roles-lista">

        <BarraListado pag={pag} archivo="roles" />

        <Tabla
          filas={pag.items}
          clave={(r) => r.id_rol}
          vacio={
            cargando ? (
              <div className="sin-roles"><h3>Cargando roles...</h3></div>
            ) : errorCarga ? (
              <div className="sin-roles"><h3>No se pudieron cargar los roles</h3><p>{errorCarga}</p></div>
            ) : (
              <div className="sin-roles">
                <h3>No se encontraron roles</h3>
                <p>Intenta realizar otra búsqueda.</p>
              </div>
            )
          }
          columnas={[
            {
              titulo: "Rol",
              render: (r) => <Doble principal={r.nombre} secundario={r.descripcion || "Sin descripción"} />,
            },
            {
              titulo: "Módulos",
              sinSalto: true,
              render: (r) => `${resumenRol(r).modulos.length} de ${MODULOS.length}`,
            },
            {
              titulo: "Privilegios",
              render: (r) => {
                const { privilegios } = resumenRol(r);
                return (
                  <span className="tabla-largo">
                    {privilegios.length ? privilegios.map((a) => a.etiqueta).join(", ") : "Ninguno"}
                  </span>
                );
              },
            },
          ]}
          interruptor={{
            render: (r) => (
              <InterruptorEstado
                activo={r.estado === "ACTIVO"}
                nombre={r.nombre}
                deshabilitado={r.sistema}
                onCambiar={() => cambiarEstado(r.id_rol)}
              />
            ),
          }}
          acciones={(r) => (
            <>
              <BotonIcono icono="ver" titulo="Consultar" onClick={() => navigate(`/roles/consultar/${r.id_rol}`)} />
              {!r.sistema && (
                <Permiso accion="editar">
                  <BotonIcono
                    icono="editar"
                    titulo="Editar"
                    tono="dorado"
                    onClick={() => navigate(`/roles/editar/${r.id_rol}`)}
                  />
                </Permiso>
              )}
              {!r.sistema && (
                <BotonEliminar icono entidad="rol" nombre={r.nombre} onConfirmar={() => eliminarRol(r.id_rol)} />
              )}
            </>
          )}
        />
      </div>

      <Paginador pag={pag} />
    </div>
  );
}