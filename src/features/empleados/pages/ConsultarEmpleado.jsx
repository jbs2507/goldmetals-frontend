import { useNavigate, useParams } from "react-router-dom";
import { etiquetaTipoDocumento } from "@/shared/utils/tiposDocumento.js";
import { formatearFecha } from "@/shared/utils/fechas.js";
import { obtenerEmpleado } from "@/features/empleados/services/empleados.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

export default function ConsultarEmpleado() {
  const navigate = useNavigate();
  const { id } = useParams();
  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista.
  const empleado = useRegistroRapido({ ruta: "/empleados", idCampo: "id_empleado", id, obtener: obtenerEmpleado, enVivo: true });

  if (empleado === undefined) {
    return (
      <div className="empleados-page">
        <div className="sin-empleados"><h3>Cargando empleado...</h3></div>
      </div>
    );
  }

  if (!empleado) {
    return (
      <div className="empleados-page">

        <div className="empleados-header">
          <div>
            <h1>Consultar empleado</h1>
          </div>
        </div>

        <div className="sin-empleados">
          <h3>Empleado no encontrado</h3>
          <p>
            No fue posible encontrar la información solicitada.
          </p>
        </div>

        <div className="consulta-acciones-empleado">
          <button
            className="btn-volver-empleado"
            onClick={() => navigate("/empleados")}
          >
            Volver
          </button>
        </div>

      </div>
    );
  }

  return (
    <div className="empleados-page">

      <div className="empleados-header">
        <div>
          <h1>Consultar empleado</h1>
        </div>

        <button
          type="button"
          className="btn-volver-empleado"
          onClick={() => navigate(empleado.con_acceso ? "/empleados?tipo=acceso" : "/empleados")}
        >
          Volver
        </button>
      </div>

      <div className="empleado-form">

        <section className="form-seccion">

          <div className="form-seccion-titulo">
            <h2>Información del empleado</h2>
            <p>
              Datos registrados en el sistema.
            </p>
          </div>

          <div className="empleado-card-body">

            <div className="dato-empleado">
              <span>Nombre completo</span>
              <strong>{empleado.nombre_completo}</strong>
            </div>


            <div className="dato-empleado">
              <span>Tipo de documento</span>
              <strong>
                {etiquetaTipoDocumento(empleado.tipo_documento)}
              </strong>
            </div>

            <div className="dato-empleado">
              <span>Número de documento</span>
              <strong>
                {empleado.numero_documento || "No registrado"}
              </strong>
            </div>

            <div className="dato-empleado">
              <span>Teléfono</span>
              <strong>
                {empleado.telefono || "No registrado"}
              </strong>
            </div>

            <div className="dato-empleado">
              <span>Cargo</span>
              <strong>
                {empleado.cargo || "No registrado"}
              </strong>
            </div>

            <div className="dato-empleado">
              <span>Correo electrónico</span>
              <strong>
                {empleado.correo || "No registrado"}
              </strong>
            </div>

            <div className="dato-empleado">
              <span>Dirección</span>
              <strong>
                {empleado.direccion || "No registrado"}
              </strong>
            </div>

            <div className="dato-empleado">
              <span>Fecha de ingreso</span>
              <strong>
                {formatearFecha(empleado.fecha_ingreso)}
              </strong>
            </div>

            <div className="dato-empleado">
              <span>Fecha de finalización</span>
              <strong>
                {empleado.fecha_finalizacion
                  ? formatearFecha(empleado.fecha_finalizacion)
                  : "Sigue vinculado"}
              </strong>
            </div>

            {empleado.con_acceso && (
              <div className="dato-empleado">
                <span>Acceso al sistema</span>
                <strong>
                  Sí: inicia sesión con su correo (rol {empleado.cargo})
                  {empleado.correo_pendiente && (
                    <span className="etiqueta-pendiente" style={{ marginLeft: 8 }} title="Todavía no escribió el código que se le envió: su usuario sigue inactivo">
                      Correo sin confirmar
                    </span>
                  )}
                </strong>
              </div>
            )}

            <div className="dato-empleado">
              <span>Estado</span>
              <strong>
                <span
                  className={`estado-empleado ${
                    empleado.estado === "ACTIVO"
                      ? "estado-empleado-activo"
                      : "estado-empleado-inactivo"
                  }`}
                >
                  {empleado.estado}
                </span>
              </strong>
            </div>

          </div>

        </section>

      </div>

    </div>
  );
}