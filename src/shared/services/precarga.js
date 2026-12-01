// Precarga de listas: deja guardada (en memoria) la lista de cada módulo conectado a la base de datos ANTES de que la
// persona entre a la pantalla, para que se dibuje al instante en vez de mostrar "Cargando...".
//  - precargarListas(): al iniciar sesión o al abrir la app con la sesión guardada (solo los módulos que el rol puede ver).
//  - precargarRuta(pathname): al pasar el mouse (o enfocar) un ítem del menú; relee la lista por detrás.
import { api } from '@/shared/services/api.js'
import { moduloDeRuta, puede } from '@/shared/services/permisos.js'

// Módulos que ya leen de la API. Cuando se conecte otro módulo, se agrega aquí (módulo -> ruta de su lista).
const LISTAS = {
  roles: '/roles',
  usuarios: '/usuarios',
  empleados: '/empleados',
  minas: '/minas',
  leyes: '/leyes',
  proveedores: '/proveedores',
  clientes: '/clientes',
  compras: '/compras',
  insumos: '/inventario', // Insumos muestra el inventario (lo que entra con las compras aprobadas)
  ventas: '/ventas',
  pedidos: '/pedidos',
  abonos: '/abonos',
  produccion: '/produccion',
  dashboard: '/dashboard/resumen', // si el rol no ve estadísticas responde 403: la precarga lo ignora
}

// Catálogos que usan los formularios de cada módulo (se precargan junto con su lista).
const EXTRAS = {
  minas: ['/minas/acopios'],
  compras: ['/catalogos/acopios', '/catalogos/leyes'],
  pedidos: ['/catalogos/minas', '/catalogos/insumos'],
}

const PAUSA_MS = 4000 // para no repetir la misma petición si el mouse pasa varias veces por el mismo ítem
const ultimaVez = new Map()

function cargar(ruta) {
  ultimaVez.set(ruta, Date.now());
  return api.get(ruta).catch(() => {}); // es solo una ayuda: si falla, la pantalla la pide normalmente
}

// Al iniciar sesión se precargan varias listas: se piden DE A DOS (no todas a la vez). Cada lista hace varias consultas a la base y
// el pooler de Supabase solo permite 15 conexiones en total; pedirlas todas juntas llenaba el límite y los guardados quedaban esperando.
const SIMULTANEAS = 2;

async function cargarEnCola(rutas) {
  const cola = [...rutas];
  const trabajar = async () => {
    while (cola.length) await cargar(cola.shift());
  };
  await Promise.all(Array.from({ length: SIMULTANEAS }, trabajar));
}

let enCurso = false; // al iniciar sesión se llama más de una vez: mientras una precarga corre, las demás se saltan

export function precargarListas() {
  if (enCurso) return;
  const rutas = [];
  for (const [modulo, ruta] of Object.entries(LISTAS)) {
    if (puede(modulo, 'ver')) {
      rutas.push(ruta);
      for (const extra of EXTRAS[modulo] || []) rutas.push(extra);
    }
  }
  enCurso = true;
  cargarEnCola(rutas).finally(() => {
    enCurso = false;
  });
}

export function precargarRuta(pathname) {
  const { modulo } = moduloDeRuta(pathname)
  const ruta = LISTAS[modulo]
  if (!ruta || !puede(modulo, 'ver')) return
  if (Date.now() - (ultimaVez.get(ruta) || 0) < PAUSA_MS) return
  cargar(ruta)
}
