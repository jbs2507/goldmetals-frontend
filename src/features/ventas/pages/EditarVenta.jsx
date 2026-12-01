import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import VentaForm from "@/features/ventas/components/VentaForm.jsx";
import {
  actualizarVenta,
  aApi,
  deApi,
  NOMBRES_DOC_VENTA,
  obtenerVenta,
} from "@/features/ventas/services/ventas.js";
import { avisoDocumentosFallidos, subirDocumentos } from "@/shared/services/documentos.js";
import { ultimaRespuesta } from "@/shared/services/api.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";

export default function EditarVenta() {
  const navigate = useNavigate();
  const { id } = useParams();

  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista;
  // refrescar:false para no pisar lo que la persona ya esté escribiendo.
  const ventaApi = useRegistroRapido({ ruta: "/ventas", idCampo: "id_venta", id, obtener: obtenerVenta, refrescar: false });
  // Se conserva el mismo objeto entre renders: el formulario se reinicia cuando cambian sus datos iniciales.
  const venta = useMemo(() => (ventaApi ? deApi(ventaApi) : ventaApi), [ventaApi]);

  if (venta === undefined || !venta || venta.estado === "ANULADA" || venta.estado === "ENTREGADA") {
    return (
      <div className="ventas-page">
        <div className="ventas-header">
          <div>
            <h1>
              Editar venta
            </h1>
          </div>
        </div>

        <div className="sin-ventas">
          <h3>
            {venta === undefined
              ? "Cargando venta..."
              : venta
              ? "Esta venta ya no se puede editar"
              : "Venta no encontrada"}
          </h3>
          <p>
            {venta === undefined
              ? ""
              : venta
              ? "Las ventas entregadas o anuladas quedan solo para consulta."
              : "No fue posible encontrar la información solicitada."}
          </p>
        </div>

        <div className="consulta-acciones-venta">
          <button
            type="button"
            className="btn-volver-venta"
            onClick={() => navigate(venta ? `/ventas/consultar/${venta.id_venta}` : "/ventas")}
          >
            Volver
          </button>
        </div>
      </div>
    );
  }

  // Si el servidor rechaza algo, se devuelve el resultado para que el formulario muestre el mensaje.
  const manejarActualizacion = async (datos) => {
    const r = await actualizarVenta(
      venta.id_venta,
      aApi(datos, { clientes: ultimaRespuesta("/clientes") || [], minas: ultimaRespuesta("/catalogos/minas") || [] })
    );
    if (!r.ok) return r;
    const fallidos = await subirDocumentos("venta", venta.id_venta, datos.archivos);
    if (fallidos.length) alert(avisoDocumentosFallidos(fallidos, NOMBRES_DOC_VENTA));
    navigate("/ventas");
    return r;
  };

  return (
    <div className="ventas-page">
      <div className="ventas-header">
        <div>
          <h1>
            Editar venta
          </h1>
        </div>

        <button
          type="button"
          className="btn-volver-venta"
          onClick={() => navigate("/ventas")}
        >
          Volver
        </button>
      </div>

      <VentaForm
        datosIniciales={venta}
        onSubmit={manejarActualizacion}
        onCancel={() => navigate("/ventas")}
        modoEdicion
      />
    </div>
  );
}
