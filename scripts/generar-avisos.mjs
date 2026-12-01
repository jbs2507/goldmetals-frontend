// Genera public/legal/THIRD-PARTY-NOTICES.txt con los paquetes que llegan al navegador
// (dependencias de producción del frontend y sus transitivas), sin agregar dependencias.
//
// Uso (desde la raíz del frontend):  npm install  &&  node scripts/generar-avisos.mjs
//
// - Con node_modules instalado: copia el texto original de LICENSE / COPYING / NOTICE de cada paquete.
// - Sin node_modules: lista cada paquete con la licencia declarada en package-lock.json y marca el texto
//   como PENDIENTE. Nunca inventa ni resume textos de licencia.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lock = JSON.parse(readFileSync(path.join(raiz, 'package-lock.json'), 'utf8'))
const pkgs = lock.packages
const SALIDA = path.join(raiz, 'public', 'legal', 'THIRD-PARTY-NOTICES.txt')

// Resuelve "nombre" desde la ruta del paquete que lo pide, igual que Node (sube por node_modules anidados).
function resolver(nombre, desde) {
  let base = desde
  for (;;) {
    const clave = (base ? base + '/' : '') + 'node_modules/' + nombre
    if (pkgs[clave]) return clave
    if (!base) return null
    const i = base.lastIndexOf('/node_modules/')
    base = i === -1 ? '' : base.slice(0, i)
  }
}

// Recorre solo dependencias de producción (y opcionales) desde la raíz.
const visitados = new Set()
function recorrer(clave) {
  const p = pkgs[clave]
  const deps = { ...(p.dependencies || {}), ...(p.optionalDependencies || {}) }
  for (const nombre of Object.keys(deps)) {
    const hijo = resolver(nombre, clave)
    if (hijo && !visitados.has(hijo)) { visitados.add(hijo); recorrer(hijo) }
  }
}
recorrer('')

const textoLicencia = (clave) => {
  const dir = path.join(raiz, clave)
  if (!existsSync(dir)) return null
  const archivos = readdirSync(dir).filter((f) => /^(licen[cs]e|copying|notice)(\.|$)/i.test(f))
  if (!archivos.length) return ''
  return archivos.map((f) => `--- ${f} ---\n${readFileSync(path.join(dir, f), 'utf8').trim()}`).join('\n\n')
}

const lic = (p) => (typeof p.license === 'string' ? p.license : p.license ? JSON.stringify(p.license) : 'SIN CAMPO license')
const lista = [...visitados].sort()
let pendientes = 0
const bloques = lista.map((clave) => {
  const p = pkgs[clave]
  const nombre = clave.split('node_modules/').pop()
  const texto = textoLicencia(clave)
  let cuerpo
  if (texto === null) { pendientes++; cuerpo = 'Texto original: PENDIENTE (node_modules no está instalado; ejecute npm install y vuelva a correr el script).' }
  else if (texto === '') { pendientes++; cuerpo = 'Texto original: PENDIENTE (el paquete no incluye LICENSE, COPYING ni NOTICE; verificar manualmente).' }
  else cuerpo = texto
  return `================================================================================\n${nombre}@${p.version}\nLicencia declarada: ${lic(p)}\n${p.resolved ? 'Origen: ' + p.resolved + '\n' : ''}\n${cuerpo}\n`
})

const encabezado = `AVISOS LEGALES DE TERCEROS - GoldMetals (frontend)
M&M Metals Gold S.A.S.

Este archivo lista los paquetes de terceros que forman parte del código que se entrega al navegador
(dependencias de producción y sus transitivas, según package-lock.json) y conserva el texto original de
sus licencias. Las herramientas de desarrollo (por ejemplo Vite) no se distribuyen a los usuarios finales.

Paquetes: ${lista.length}. Con texto original pendiente de verificar: ${pendientes}.
Generado con scripts/generar-avisos.mjs.

`
writeFileSync(SALIDA, encabezado + bloques.join('\n'), 'utf8')
console.log(`OK: ${lista.length} paquetes de producción -> ${path.relative(raiz, SALIDA)} (${pendientes} con texto pendiente)`)
