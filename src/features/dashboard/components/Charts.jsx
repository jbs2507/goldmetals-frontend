import { useTamano } from '@/features/dashboard/hooks/useTamano.js'
import { nombreMes } from '@/features/dashboard/services/dashboard.js'

// serie: [{ mes: '2026-10', ventas, compras }] de los últimos 6 meses (viene de la API).
export function BarChart({ w = 620, h = 240, serie = [], mostrarVentas = true, mostrarCompras = true }) {
  const n = Math.max(1, serie.length)
  const bw = (w - 40) / n
  // La altura de cada barra es proporcional al valor más grande (sin datos: barras en cero).
  const max = Math.max(1, ...serie.map((d) => (mostrarVentas ? d.ventas || 0 : 0)), ...serie.map((d) => (mostrarCompras ? d.compras || 0 : 0)))
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={{ display: 'block' }}>
      <defs>
        <linearGradient id="gg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7e08a" />
          <stop offset="1" stopColor="#b98010" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1="30" x2={w} y1={10 + (i * (h - 40)) / 3} y2={10 + (i * (h - 40)) / 3} stroke="var(--ln)" />
      ))}
      {serie.map((d, i) => {
        const x = 34 + i * bw
        const a = mostrarVentas ? ((d.ventas || 0) / max) * (h - 40) : 0
        const b = mostrarCompras ? ((d.compras || 0) / max) * (h - 40) : 0
        return (
          <g key={d.mes}>
            {mostrarVentas && <rect x={x} y={h - 20 - a} width={bw * 0.34} height={a} rx="5" fill="url(#gg)" />}
            {mostrarCompras && <rect x={x + (mostrarVentas ? bw * 0.38 : 0)} y={h - 20 - b} width={bw * 0.34} height={b} rx="5" style={{ fill: 'var(--b2)' }} />}
            <text x={x + bw * 0.36} y={h - 4} fontSize="11" textAnchor="middle" fill="var(--mu)">{nombreMes(d.mes)}</text>
          </g>
        )
      })}
    </svg>
  )
}

// distribucion: [{ name, color, value }] con value en porcentaje (suma 100). Sin datos se dibuja el aro vacío.
export function Donut({ size = 150, label = '', distribucion = [] }) {
  const r = size / 2 - 12
  const L = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="don">
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="18" style={{ stroke: 'var(--ln)' }} />
        {distribucion.map((d) => {
          const el = (
            <circle key={d.name} cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="18"
              style={{ stroke: d.color }} strokeDasharray={`${(L * d.value) / 100 - 3} ${L}`}
              strokeDashoffset={-(offset * L) / 100} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
          )
          offset += d.value
          return el
        })}
        <text x={size / 2} y={size / 2 + 6} textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--tx)">{label}</text>
      </svg>
      <ul>
        {distribucion.map((d) => (
          <li key={d.name}>
            <span><u style={{ background: d.color }} />{d.name}</span>
            <b>{d.value} %</b>
          </li>
        ))}
      </ul>
      {distribucion.length === 0 && <p className="s" style={{ margin: 0 }}>Sin ventas en este período</p>}
    </div>
  )
}
