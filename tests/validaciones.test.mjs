import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validarCampo, validarNumeroDocumento, validarPlaca, validarArchivo, validarContrasenaNueva,
  filtrarSoloLetras, filtrarSoloDigitos, RE_CORREO, MAX_NUMERO, validarFormulario,
} from '../src/shared/utils/validaciones.js'
import { formatearFecha } from '../src/shared/utils/fechas.js'

test('campo obligatorio y números', () => {
  assert.equal(validarCampo('', { requerido: true }), 'Campo obligatorio')
  assert.equal(validarCampo('  ', { requerido: true }), 'Campo obligatorio')
  assert.equal(validarCampo('abc', { tipo: 'number' }), 'Número no válido')
  assert.equal(validarCampo('0', { tipo: 'number', requerido: true }), 'Debe ser mayor a 0')
  assert.equal(validarCampo('-3', { tipo: 'number' }), 'No puede ser negativo')
  assert.equal(validarCampo('5', { tipo: 'number', min: 10 }), 'El valor mínimo es 10')
  assert.equal(validarCampo('50', { tipo: 'number', max: 10 }), 'El valor máximo es 10')
  assert.equal(validarCampo(String(MAX_NUMERO + 1), { tipo: 'number' }), 'El valor es demasiado grande')
  assert.equal(validarCampo('12.5', { tipo: 'number', requerido: true }), '')
})

test('filtros de letras y dígitos', () => {
  assert.equal(filtrarSoloLetras('Ana123 María!'), 'Ana María')
  assert.equal(filtrarSoloDigitos('12a3-4b'), '123-4')
})

test('correo', () => {
  assert.ok(RE_CORREO.test('m.metalsgoldsas@gmail.com'))
  assert.ok(!RE_CORREO.test('sin-arroba.com'))
})

test('documento y placa', () => {
  assert.equal(validarNumeroDocumento('CC', ''), '')
  assert.notEqual(validarNumeroDocumento('CC', '12'), '')
  assert.equal(validarNumeroDocumento('CC', '1033490247'), '')
  assert.notEqual(validarNumeroDocumento('CC', '0000000000'), '')
  assert.equal(validarPlaca('ABC123'), '')
  assert.equal(validarPlaca('abc12d'), '')
  assert.notEqual(validarPlaca('AB1234'), '')
  assert.equal(validarPlaca(''), '')
})

test('archivos: formato, vacío y tamaño', () => {
  assert.equal(validarArchivo(null), '')
  assert.equal(validarArchivo('doc.pdf'), '')
  assert.match(validarArchivo({ name: 'x.exe', size: 10 }), /Formato no permitido/)
  assert.equal(validarArchivo({ name: 'x.pdf', size: 0 }), 'El archivo está vacío')
  assert.match(validarArchivo({ name: 'x.pdf', size: 6 * 1024 * 1024 }), /5 MB/)
  assert.equal(validarArchivo({ name: 'x.PDF', size: 1000 }), '')
})

test('contraseña nueva', () => {
  assert.equal(validarContrasenaNueva(''), 'Campo obligatorio')
  assert.match(validarContrasenaNueva('abc1'), /mínimo 8/)
  assert.match(validarContrasenaNueva('abcdefgh'), /letra y un número/)
  assert.match(validarContrasenaNueva(' abcdefg1'), /espacios/)
  assert.equal(validarContrasenaNueva('Clave2026'), '')
})

test('formulario completo y fechas', () => {
  const r = validarFormulario({ nombre: '', edad: '5' }, { nombre: { requerido: true }, edad: { tipo: 'number' } })
  assert.ok(r && typeof r === 'object')
  assert.equal(formatearFecha('2026-09-23'), '23/09/2026')
  assert.equal(formatearFecha(''), 'No registrada')
})
