// Resumen del Dashboard: lo que calcula la API (/api/dashboard/resumen) con ventas, compras e inventario reales.
import { api, intentar } from '@/shared/services/api.js'

export const obtenerResumen = () => intentar(api.get('/dashboard/resumen'))

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

/** "2026-10" -> "Oct" */
export const nombreMes = (clave) => MESES[Number(String(clave).slice(5, 7)) - 1] || ''

/** Pesos colombianos sin decimales: 1234567 -> "$1.234.567". */
export const formatoPesos = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CO')}`

/** Cantidades de inventario: hasta 2 decimales. */
export const formatoCantidad = (n) => (Number(n) || 0).toLocaleString('es-CO', { maximumFractionDigits: 2 })

/** Variación contra el mes anterior: "+12 % vs mes anterior"; "—" si el mes anterior no tuvo movimiento. */
export const textoVariacion = (v) => (v === null || v === undefined ? '—' : `${v > 0 ? '+' : ''}${v} % vs mes anterior`)
