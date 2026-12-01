import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import DocumentoAdjunto from "@/shared/components/DocumentoAdjunto.jsx";
import Permiso from "@/shared/components/Permiso.jsx";
import { obtenerCompra } from "@/features/compras/services/compras.js";
import { useRegistroRapido } from "@/shared/hooks/useRegistroRapido.js";
import { documentoDe } from "@/shared/services/documentos.js";
import { formatearFecha } from "@/shared/utils/fechas.js";

const ConsultarCompra = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  // undefined = cargando, null = no existe. Se muestra al instante lo que ya trajo la lista.
  const compra = useRegistroRapido({ ruta: "/compras", idCampo: "id_compra", id, obtener: obtenerCompra });

  if (compra === undefined) {
    return (
      <div className="compras-page">
        <div className="sin-compras"><h3>Cargando compra...</h3></div>
      </div>
    );
  }

  if (!compra) {
    return (
      <div className="compras-page">
        <div className="sin-compras">
          <h3>Compra no encontrada</h3>
          <p>No fue posible encontrar la información solicitada.</p>
          <button type="button" className="btn-volver-compra" onClick={() => navigate("/compras")}>
            ← Volver
          </button>
        </div>
      </div>
    );
  }

  // La compra se guarda con una línea de detalle por insumo; esta pantalla muestra la primera (la que maneja el formulario).
  const detalle = (compra.detalles && compra.detalles[0]) || {};

  const formatoMoneda = (valor) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: compra.moneda,
      maximumFractionDigits: 2,
    }).format(Number(valor) || 0);
  };

  return (
    <div className="compras-page">

      {/* ENCABEZADO */}
      <div className="compras-header">
        <div>
          <h1>
            Consultar compra #{compra.id_compra}
          </h1>
        </div>

        <button
          type="button"
          className="btn-volver-compra"
          onClick={() => navigate("/compras")}
        >
          ← Volver
        </button>
      </div>

      <div className="compra-form">

      {/* INFORMACIÓN GENERAL */}
      <section className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Información de la compra #{compra.id_compra}</h2>
          <p>Datos registrados de la compra.</p>
        </div>

        <div className="consulta-grid">

          <div className="consulta-dato">
            <span>Estado</span>
            <strong>
              <span className={`estado estado-${compra.estado.toLowerCase()}`}>
                {compra.estado}
              </span>
            </strong>
          </div>

          {compra.estado === "ANULADA" && compra.motivo_anulacion && (
            <div className="consulta-dato">
              <span>Motivo de anulación</span>
              <strong>{compra.motivo_anulacion}</strong>
            </div>
          )}

          <div className="consulta-dato">
            <span>Fecha de compra</span>
            <strong>{formatearFecha(compra.fecha_compra)}</strong>
          </div>

          <div className="consulta-dato">
            <span>Proveedor asociado</span>
            <strong>{compra.proveedor}</strong>
          </div>

          <div className="consulta-dato">
            <span>Acopio</span>
            <strong>{compra.acopio}</strong>
          </div>

          <div className="consulta-dato">
            <span>Departamento</span>
            <strong>{compra.departamento || "—"}</strong>
          </div>

          <div className="consulta-dato">
            <span>Moneda</span>
            <strong>{compra.moneda}</strong>
          </div>

          <Permiso dato="precios"><div className="consulta-dato">
            <span>Tasa de cambio</span>
            <strong>{compra.tasa_cambio ?? "—"}</strong>
          </div></Permiso>

        </div>
      </section>

      {/* DETALLE */}
      <section className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Detalle de la compra</h2>
          <p>Insumo, cantidades y valores.</p>
        </div>

        <div className="consulta-grid">

          <Permiso dato="cantidades"><div className="consulta-dato">
            <span>Peso</span>
            <strong>{detalle.peso} g</strong>
          </div></Permiso>

          <Permiso dato="cantidades"><div className="consulta-dato">
            <span>Ley</span>
            <strong>{detalle.ley_nombre ?? detalle.ley ?? "—"}</strong>
          </div></Permiso>

          <Permiso dato="precios"><div className="consulta-dato">
            <span>Precio unitario</span>
            <strong>
              {formatoMoneda(detalle.precio_unitario)}
            </strong>
          </div></Permiso>

          <Permiso dato="precios"><div className="consulta-dato">
            <span>Valor de regalías</span>
            <strong>
              {formatoMoneda(detalle.valor_regalias)}
            </strong>
          </div></Permiso>

          <Permiso dato="precios"><div className="consulta-dato consulta-total">
            <span>Valor total</span>
            <strong>
              {formatoMoneda(compra.valor_total)}
            </strong>
          </div></Permiso>

        </div>
      </section>

      {/* DOCUMENTOS */}
      <section className="form-seccion">
        <div className="form-seccion-titulo">
          <h2>Documentos de la compra</h2>
          <p>Documentos cargados. Puedes verlos o descargarlos.</p>
        </div>

        <div className="documentos-unificados-grid">
          <DocumentoAdjunto
            titulo="Certificado de origen"
            name="certificadoOrigen"
            value={documentoDe(compra, "CERTIFICADO_ORIGEN")}
            disabled
          />

          <DocumentoAdjunto
            titulo="Resultado de laboratorio"
            name="resultadoLaboratorio"
            value={documentoDe(compra, "RESULTADO_LABORATORIO")}
            disabled
          />

          <DocumentoAdjunto
            titulo="Factura"
            name="factura"
            value={documentoDe(compra, "FACTURA")}
            disabled
          />
        </div>
      </section>

      </div>

    </div>
  );
};

export default ConsultarCompra;