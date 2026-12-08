// Pruebas sin dependencias: `npm test` (usa el ejecutor de Node.js). Cubren los datos de la página pública de Licencias.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TABLAS, SERVICIOS, LICENCIAS_RESUMEN, SECCIONES, URL_LICENCIA } from '../src/features/legal/data/licencias.js'

const tieneEnlace = (c) => (Array.isArray(c) ? c.some(tieneEnlace) : Boolean(c && typeof c === 'object' && /^https:\/\//.test(c.url)))

test('cada tecnología de las tablas tiene su enlace https', () => {
  for (const t of TABLAS) {
    for (const fila of t.filas) assert.ok(tieneEnlace(fila[0]), `Sin enlace: ${t.id} / ${JSON.stringify(fila[0])}`)
  }
})

test('cada fila trae tantas celdas como columnas', () => {
  for (const t of TABLAS) for (const fila of t.filas) assert.equal(fila.length, t.columnas.length, `${t.id}: ${JSON.stringify(fila[0])}`)
})

test('los servicios externos y las licencias resumidas tienen enlace', () => {
  for (const s of SERVICIOS.lista) assert.ok(s.terminos && /^https:\/\//.test(s.terminos.url), `Servicio sin enlace: ${s.nombre}`)
  for (const l of LICENCIAS_RESUMEN) assert.match(l.url, /^https:\/\//)
})

test('el índice cubre las 8 secciones y las licencias conocidas apuntan a https', () => {
  assert.equal(SECCIONES.length, 8)
  for (const url of Object.values(URL_LICENCIA)) assert.match(url, /^https:\/\//)
})
