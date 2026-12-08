import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BarChart, Donut } from './Charts.jsx'
import { useTamano } from '@/features/dashboard/hooks/useTamano.js'
import { codigoPedido } from '@/features/pedidos/services/pedidos.js'
import { formatearFecha } from '@/shared/utils/fechas.js'
import { formatoCantidad, formatoPesos, nombreMes, textoVariacion } from '@/features/dashboard/services/dashboard.js'
import { cargarPrecios, precioOroPorGramo, preciosGuardados } from '@/shared/services/precios.js'

// Indicadores del mes y existencias de hoy (de la API). Solo se dibujan los que el rol puede ver (el resto no aparece, ni en cero).
// `ver` = { ventas, compras, stock }.
export const KpiRow = ({ resumen, ver = { ventas: true, compras: true, stock: true } }) => {
  const f = resumen?.finanzas
  const kpis = [
    ver.ventas && { id: 'ventas', gold: true, label: 'VENTAS DEL MES', value: formatoPesos(f?.mes_actual?.ventas), delta: textoVariacion(f?.variacion?.ventas) },
    ver.compras && { id: 'compras', label: 'COMPRAS DEL MES', value: formatoPesos(f?.mes_actual?.compras), delta: textoVariacion(f?.variacion?.compras) },
    ver.stock && { id: 'stock', label: 'STOCK DE ORO', value: `${formatoCantidad(resumen?.stock?.oro_g)} gr`, delta: '—' },
    ver.stock && { id: 'stock-polimetalicos', label: 'STOCK DE INSUMOS POLIMETÁLICOS', value: `${formatoCantidad(resumen?.stock?.polimetalicos_gt)} g/t`, delta: '—' },
  ].filter(Boolean)
  if (kpis.length === 0) return null
  return (
    <div className="kg">
      {kpis.map((k) => (
        <div key={k.id} className={'kc' + (k.gold ? ' gd' : '')}>
          <small>{k.label}</small>
          <b className="g">{k.value}</b>
          <span className="tag">{k.delta}</span>
        </div>
      ))}
    </div>
  )
}

// `ver` = { ventas, compras }: la gráfica solo muestra las series que el rol puede ver.
export const ChartCard = ({ resumen, ver = { ventas: true, compras: true } }) => {
  const [ref, tam] = useTamano()
  return (
  <div className="c chart-card">
    <div className="hd">
      <div>
        <h3>Compra y venta de insumos polimetálicos y oro</h3>
        <div className="s">Últimos 6 meses · valores en pesos (COP)</div>
      </div>
      <span className="pill">Año {new Date().getFullYear()}</span>
    </div>
    <div className="lg">
      {ver.ventas && <span><u style={{ background: '#e0aa2b' }} />Ventas</span>}
      {ver.compras && <span><u style={{ background: 'var(--b2)' }} />Compras</span>}
    </div>
    <div className="chart-area" ref={ref}>
      <BarChart w={tam.w} h={tam.h} serie={resumen?.finanzas?.serie || []} mostrarVentas={ver.ventas} mostrarCompras={ver.compras} />
    </div>
  </div>
  )
}

const MATERIALES = {
  ORO_LINGOTE: { name: 'Oro en lingotes', color: '#e0aa2b' },
  ARENAS_POLIMETALICAS: { name: 'Arenas polimetálicas', color: 'var(--b2)' },
}

const PERIODOS = [
  { id: 'dia', etiqueta: 'Día' },
  { id: 'mes', etiqueta: 'Mes' },
  { id: 'anio', etiqueta: 'Año' },
]

export const DistCard = ({ resumen }) => {
  const [periodo, setPeriodo] = useState('anio')
  const hoy = new Date()
  const marca = { dia: 'Hoy', mes: nombreMes(`${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`), anio: String(hoy.getFullYear()) }[periodo]
  const datos = (resumen?.finanzas?.distribucion?.[periodo] || []).map((d) => ({
    name: MATERIALES[d.material]?.name || d.material,
    color: MATERIALES[d.material]?.color || 'var(--mu)',
    value: d.porcentaje,
  }))
  return (
    <div className="c dist-card">
      <div className="hd">
        <div>
          <h3>Distribución actual de los productos</h3>
          <div className="s">Ventas por producto · {periodo === 'dia' ? 'hoy' : periodo === 'mes' ? 'este mes' : `año ${hoy.getFullYear()}`}</div>
        </div>
        <div className="seg">
          {PERIODOS.map((p) => (
            <div key={p.id} className={periodo === p.id ? 'on' : ''} role="button" tabIndex={0}
              onClick={() => setPeriodo(p.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setPeriodo(p.id)}>
              {p.etiqueta}
            </div>
          ))}
        </div>
      </div>
      <Donut size={104} label={marca} distribucion={datos} />
    </div>
  )
}

// Pedidos vigentes (abiertos, en producción o listos, aún sin entregar), de la API. Salen primero los que se entregan antes.
// En grande va lo ya producido y en pequeño lo que piden; el pedido se identifica por su código (un cliente puede tener varios).
const ListaPedidos = ({ titulo, grupo, unidad }) => {
  const { total = 0, items = [] } = grupo || {}
  const num = (n) => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 2 })
  return (
    <div className="c">
      <div className="hd">
        <div>
          <h3>{titulo}</h3>
          <div className="s">Compromisos de entrega vigentes</div>
        </div>
        <span className="pill">{total} activos</span>
      </div>
      {items.map((p) => (
        <div className="ord" key={p.id_pedido}>
          <div className="m"><b>{p.cliente}</b><small>{codigoPedido(p.id_pedido)} · Entrega: {formatearFecha(p.entrega)}</small></div>
          <div className="r"><b>{num(p.listo)} {unidad}</b><small>Piden: {num(p.piden)} {unidad}</small></div>
        </div>
      ))}
      {total > items.length && <div className="s">y {total - items.length} más en Pedidos</div>}
      {total === 0 && <div className="s">No hay pedidos vigentes</div>}
    </div>
  )
}

export const OrdersCard = ({ resumen }) => (
  <ListaPedidos titulo="Pedidos de materiales polimetálicos" grupo={resumen?.pedidos_vigentes?.polimetalicos} unidad="g/t" />
)

export const GoldOrdersCard = ({ resumen }) => (
  <ListaPedidos titulo="Pedidos de lingotes de oro" grupo={resumen?.pedidos_vigentes?.oro} unidad="gr" />
)

// =========================================
// PRECIOS DEL DÍA (oro y dólar en vivo)
// La lógica de consulta y caché está en utils/precios.js
// =========================================

const formatoMoneda = (n) =>
  n.toLocaleString('es-CO', { maximumFractionDigits: 2 })

// Estilos del botón "Actualizar precios" y del aviso (van aquí para que viajen con el componente).
const ESTILOS_ACTUALIZAR = `
.px-actualizar {
  margin-top: 10px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 14px;
  border: 1px solid #e6b53a;
  border-radius: 999px;
  background: #e6b53a22;
  color: #f7e08a;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 400;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.px-actualizar:hover:not(:disabled) {
  background: #e6b53a;
  color: #2a1d05;
}
.px-actualizar:focus-visible {
  outline: 2px solid #f7e08a;
  outline-offset: 2px;
}
.px-actualizar:disabled {
  opacity: 0.75;
  cursor: wait;
}
.px-actualizar-ico {
  display: inline-block;
  font-size: 15px;
  line-height: 1;
}
.px-actualizar-ico.girando {
  animation: px-girar 0.8s linear infinite;
}
@keyframes px-girar {
  to { transform: rotate(360deg); }
}
.px-aviso {
  position: fixed;
  top: 22px;
  right: 24px;
  z-index: 3000;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 18px;
  border-radius: 12px;
  background: #1f6b3a;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28);
  animation: px-aviso-in 0.2s ease both;
}
@keyframes px-aviso-in {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}
`

export const PricesCard = () => {
  // Lo último guardado se dibuja al instante; la consulta a las APIs corre por detrás.
  const [precios, setPrecios] = useState(() => preciosGuardados())
  const [error, setError] = useState('')
  const [actualizando, setActualizando] = useState(false)
  const [aviso, setAviso] = useState('')
  const temporizador = useRef(null)

  function mostrarAviso(texto) {
    setAviso(texto)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setAviso(''), 3500)
  }

  useEffect(() => () => clearTimeout(temporizador.current), [])

  async function actualizar() {
    if (actualizando) return
    setActualizando(true)
    try {
      const datos = await cargarPrecios({ forzar: true })
      // Si se pulsó muy seguido, no hay datos nuevos: se avisa sin repetir la consulta.
      const nuevos = !precios || datos.actualizado !== precios.actualizado
      setPrecios(datos)
      setError('')
      mostrarAviso(
        nuevos
          ? 'Los precios se actualizaron correctamente'
          : 'Los precios ya están actualizados'
      )
    } catch (e) {
      // Se conservan los precios que ya se estaban mostrando.
      setError('No se pudo actualizar ahora. Se muestran los últimos precios guardados.')
    } finally {
      setActualizando(false)
    }
  }

  // Carga automática al abrir el Dashboard: consulta precios nuevos de una vez (no espera a que venza la caché de 1 h).
  // Si falla, reintenta sola (4 veces, cada vez esperando un poco más) y también cuando vuelve la conexión.
  // Mientras el Dashboard sigue abierto se vuelve a actualizar cada 5 minutos y al volver a la pestaña.
  useEffect(() => {
    let activo = true
    let intento = 0
    let reintento = null

    async function cargar() {
      clearTimeout(reintento)
      try {
        const datos = await cargarPrecios({ refrescar: true })
        if (!activo) return
        setPrecios(datos)
        // Si solo respondió una fuente, se muestran los datos y se vuelve a intentar más tarde.
        if (datos.parcial && intento < 4) {
          intento += 1
          reintento = setTimeout(cargar, 5000 * intento)
        } else {
          setError('')
        }
      } catch (e) {
        if (!activo) return
        intento += 1
        if (intento <= 4) {
          setError('Cargando los precios… reintentando.')
          reintento = setTimeout(cargar, 3000 * intento)
        } else {
          setError('No se pudieron cargar los precios. Revisa tu conexión y pulsa «Actualizar precios».')
        }
      }
    }

    const alVolverInternet = () => {
      intento = 0
      cargar()
    }

    // Actualización silenciosa: no muestra errores ni mueve nada si no hay datos nuevos.
    async function refrescarEnSegundoPlano() {
      try {
        const datos = await cargarPrecios({ refrescar: true })
        if (activo && !datos.parcial) setPrecios(datos)
      } catch {
        /* se siguen mostrando los últimos precios */
      }
    }

    const alVolverALaPestana = () => {
      if (!document.hidden) refrescarEnSegundoPlano()
    }

    const cadaCincoMin = setInterval(() => {
      if (!document.hidden) refrescarEnSegundoPlano()
    }, 5 * 60 * 1000)

    cargar()
    window.addEventListener('online', alVolverInternet)
    document.addEventListener('visibilitychange', alVolverALaPestana)

    return () => {
      activo = false
      clearTimeout(reintento)
      clearInterval(cadaCincoMin)
      window.removeEventListener('online', alVolverInternet)
      document.removeEventListener('visibilitychange', alVolverALaPestana)
    }
  }, [])

  const gramoCop = precios ? precioOroPorGramo(precios, 'COP') : null
  const hora = precios
    ? new Date(precios.actualizado).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div className="c px px-top">
      <div className="px-info">
        <h3 style={{ fontWeight: 400 }}>Precios del día</h3>
        <div className="s">
          Oro y dólar en tiempo real{hora ? ` · actualizado ${hora}` : ''}
        </div>
        <button
          type="button"
          className="px-actualizar"
          onClick={actualizar}
          disabled={actualizando}
        >
          <span className={'px-actualizar-ico' + (actualizando ? ' girando' : '')} aria-hidden="true">↻</span>
          {actualizando ? 'Actualizando…' : 'Actualizar precios'}
        </button>
        <style>{ESTILOS_ACTUALIZAR}</style>
        {aviso &&
          createPortal(
            <div className="px-aviso" role="status" aria-live="polite">
              <span aria-hidden="true">✓</span> {aviso}
            </div>,
            document.body
          )}
      </div>
      <div className="v">
        <div>
          <small>Oro (USD/oz)</small>
          <b>{precios ? `$${formatoMoneda(precios.oro)}` : '$— —'}</b>
        </div>
        <div>
          <small>Oro (COP/gramo)</small>
          <b>{gramoCop ? `$${formatoMoneda(gramoCop)}` : '$— —'}</b>
        </div>
        <div>
          <small>Dólar (USD → COP)</small>
          <b>{precios ? `$${formatoMoneda(precios.cop)}` : '$— —'}</b>
        </div>
      </div>
      {error && <div className="wn">⚠ {error}</div>}
    </div>
  )
}
