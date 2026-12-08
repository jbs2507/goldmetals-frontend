import { useNavigate, useParams } from "react-router-dom";

import ClienteForm from "@/features/clientes/components/ClienteForm.jsx";
import { cambiarEstadoCliente, obtenerCliente } from "@/features/clientes/services/clientes.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

export default function EditarCliente() {
  const navigate = useNavigate();
  const { id } = useParams();
  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista;
  // refrescar:false para no pisar lo que la persona ya esté escribiendo.
  const cliente = useRegistroRapido({
    ruta: "/clientes",
    idCampo: "id_cliente",
    id,
    obtener: obtenerCliente,
    refrescar: false,
  });

  if (cliente === undefined) {
    return (
      <div className="clientes-page">
        <div className="sin-clientes"><h3>Cargando cliente...</h3></div>
      </div>
    );
  }

  if (!cliente) {
    return (
      <div className="clientes-page">

        <div className="sin-clientes">
          <h2>
            Cliente no encontrado
          </h2>

          <button
            type="button"
            className="btn-volver-cliente"
            onClick={() => navigate("/clientes")}
          >
            ← Volver
          </button>
        </div>

      </div>
    );
  }

  const handleGuardar = async (datos) => {
    // En edición solo cambia el estado; el resto de datos queda bloqueado.
    const r = await cambiarEstadoCliente(cliente.id_cliente, datos.estado);
    if (r.ok) navigate("/clientes");
    return r;
  };

  return (
    <div className="clientes-page">

      <div className="clientes-header">

        <div>
          <h1>
            Editar cliente
          </h1>
        </div>

        <button
          type="button"
          className="btn-volver-cliente"
          onClick={() => navigate("/clientes")}
        >
          ← Volver
        </button>

      </div>

      <ClienteForm
        cliente={cliente}
        soloEstado
        onGuardar={handleGuardar}
        onCancelar={() => navigate("/clientes")}
      />

    </div>
  );
}