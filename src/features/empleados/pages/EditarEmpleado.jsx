import { useNavigate, useParams } from "react-router-dom";
import EmpleadoForm from "@/features/empleados/components/EmpleadoForm.jsx";
import { actualizarEmpleado, obtenerEmpleado } from "@/features/empleados/services/empleados.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

export default function EditarEmpleado() {
  const navigate = useNavigate();
  const { id } = useParams();
  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista;
  // refrescar:false para no pisar lo que la persona ya esté escribiendo.
  const empleado = useRegistroRapido({
    ruta: "/empleados",
    idCampo: "id_empleado",
    id,
    obtener: obtenerEmpleado,
    refrescar: false,
  });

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
            <h1>Editar empleado</h1>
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

  // Si el servidor rechaza algo, se devuelve el resultado para que el formulario muestre el mensaje.
  const volver = () => navigate(empleado.con_acceso ? "/empleados?tipo=acceso" : "/empleados");

  const manejarActualizacion = async (datos) => {
    const r = await actualizarEmpleado(empleado.id_empleado, {
      ...datos,
      fecha_finalizacion: datos.fecha_finalizacion || null,
    });
    if (r.ok) volver();
    return r;
  };

  return (
    <div className="empleados-page">

      <div className="empleados-header">
        <div>
          <h1>Editar empleado</h1>
        </div>

        <button
          type="button"
          className="btn-volver-empleado"
          onClick={volver}
        >
          Volver
        </button>
      </div>

      <EmpleadoForm
        datosIniciales={empleado}
        conAcceso={Boolean(empleado.con_acceso)}
        onSubmit={manejarActualizacion}
        onCancel={volver}
        modoEdicion
      />

    </div>
  );
}