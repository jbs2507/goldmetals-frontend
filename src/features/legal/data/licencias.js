// Contenido de la página "Licencias y reconocimientos" (ruta pública /licencias).
// Todo el texto, las tablas y los enlaces viven aquí; los componentes solo los dibujan.
//
// Versiones y licencias: salen de package.json y package-lock.json (frontend y backend), revisados el 2026-12-01.
// Donde la licencia salga del lock pero aún no se haya contrastado con el archivo LICENSE instalado, se indica.
// «Por verificar» = dato que no se pudo confirmar. No se inventan licencias.

export const NOMBRE_EMPRESA = 'M&M Metals Gold S.A.S.'
export const FECHA_ACTUALIZACION = '1 de diciembre de 2026' // ajustar a la fecha real de publicación
export const ANIO = 2026
export const URL_AVISOS_TERCEROS = '/legal/THIRD-PARTY-NOTICES.txt'

export const SECCIONES = [
  { id: 'general', titulo: 'Información general' },
  { id: 'propiedad-intelectual', titulo: 'Propiedad intelectual' },
  { id: 'tecnologias', titulo: 'Tecnologías y componentes de software' },
  { id: 'licencias-terceros', titulo: 'Licencias de software de terceros' },
  { id: 'tipografias', titulo: 'Tipografías y recursos visuales' },
  { id: 'servicios', titulo: 'Servicios y plataformas externas' },
  { id: 'reconocimientos', titulo: 'Reconocimientos' },
  { id: 'consulta', titulo: 'Consulta y actualización de licencias' },
]

export const GENERAL = [
  'GoldMetals es una solución tecnológica desarrollada para apoyar la gestión administrativa y operativa de M&M Metals Gold S.A.S., facilitando los procesos de compras de oro, insumos, inventario, pedidos, abonos, producción, ventas, gestión de clientes, proveedores, empleados, minas y acopios.',
  'Para su desarrollo se han integrado diferentes tecnologías, bibliotecas de software, tipografías y servicios externos que contribuyen a su funcionamiento, seguridad, accesibilidad y experiencia de usuario.',
  'Esta sección informa sobre las licencias aplicables a dichos componentes y reconoce los derechos de sus respectivos autores y colaboradores.',
]

export const PROPIEDAD_INTELECTUAL = [
  'El código fuente original, los diseños originales, las funcionalidades desarrolladas, la documentación y los demás elementos propios de GoldMetals están protegidos por la legislación aplicable en materia de propiedad intelectual y derechos de autor.',
  'Los derechos sobre estos elementos corresponden a sus respectivos titulares, de acuerdo con los acuerdos de desarrollo, autorización y licenciamiento aplicables.',
  'El acceso al aplicativo no implica la transferencia de derechos de propiedad intelectual ni concede permisos adicionales sobre su código fuente, documentación o identidad visual.',
  'Las bibliotecas y componentes de terceros conservan sus licencias originales y los derechos reconocidos en ellas.',
]

export const TECNOLOGIAS_INTRO =
  'GoldMetals incorpora tecnologías de código abierto que permiten implementar sus funcionalidades. Las versiones indicadas son las registradas en los archivos package-lock.json del proyecto.'

// Enlaces de cada tecnología: una celda puede ser texto, un enlace L(texto, url) o varios enlaces en una lista.
const L = (t, url) => ({ t, url })
const npm = (nombre, texto = nombre) => L(texto, `https://www.npmjs.com/package/${nombre}`)

// Licencias que se muestran como enlace cuando aparecen tal cual en la columna «Licencia».
export const URL_LICENCIA = {
  'MIT': 'https://opensource.org/license/mit',
  'MIT-0': 'https://opensource.org/license/mit-0',
  'Apache 2.0': 'https://www.apache.org/licenses/LICENSE-2.0',
  'ISC': 'https://opensource.org/license/isc-license-txt',
  'BSD 2-Clause': 'https://opensource.org/license/bsd-2-clause',
  'BSD 3-Clause': 'https://opensource.org/license/bsd-3-clause',
  'PostgreSQL License': 'https://www.postgresql.org/about/licence/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'Blue Oak Model License 1.0.0': 'https://blueoakcouncil.org/license/1.0.0',
  '0BSD (Zero-Clause BSD)': 'https://opensource.org/license/0bsd',
}

const PENDIENTE = 'Por verificar'
const LOCK = 'según package-lock.json'

const COL_TEC = ['Tecnología', 'Versión', 'Licencia']

export const TABLAS = [
  {
    id: 'frontend',
    titulo: 'Tecnologías del frontend (llegan al navegador)',
    columnas: COL_TEC,
    filas: [
      [L('React', 'https://react.dev/'), '18.3.1', 'MIT'],
      [L('React DOM', 'https://react.dev/reference/react-dom'), '18.3.1', 'MIT'],
      [L('React Router DOM', 'https://reactrouter.com/'), '7.18.4', 'MIT'],
    ],
    nota: 'Estas son las tres dependencias directas de producción. Sus dependencias transitivas de producción (cookie, js-tokens, loose-envify, react-router, scheduler y set-cookie-parser) también declaran licencia MIT en el package-lock.json.',
  },
  {
    id: 'backend',
    titulo: 'Tecnologías del backend (solo se ejecutan en el servidor)',
    columnas: COL_TEC,
    filas: [
      [L('Node.js', 'https://nodejs.org/'), '18 o superior', 'MIT y avisos de terceros'],
      [L('Express', 'https://expressjs.com/'), '5.3.0', 'MIT'],
      [[L('PostgreSQL', 'https://www.postgresql.org/'), ' (', L('Supabase', 'https://supabase.com/'), ')'], PENDIENTE, 'PostgreSQL License'],
      [L('Node-postgres (pg)', 'https://node-postgres.com/'), '8.23.1', 'MIT'],
      [L('jsonwebtoken', 'https://github.com/auth0/node-jsonwebtoken'), '9.0.3', 'MIT'],
      [L('bcryptjs', 'https://github.com/dcodeIO/bcrypt.js'), '2.4.3', `MIT (${LOCK}; texto del LICENSE por verificar)`],
      [L('CORS', 'https://github.com/expressjs/cors'), '2.8.6', 'MIT'],
      [L('Helmet', 'https://helmetjs.github.io/'), '8.3.0', 'MIT'],
      [L('Morgan', 'https://github.com/expressjs/morgan'), '1.12.1', 'MIT'],
      [L('dotenv', 'https://github.com/motdotla/dotenv'), '16.6.1', 'BSD 2-Clause'],
      [L('Nodemailer', 'https://nodemailer.com/'), '10.2.1', 'MIT-0'],
      [L('docx', 'https://docx.js.org/'), '9.15.0', 'MIT'],
      [L('PDFKit', 'https://pdfkit.org/'), '0.15.2', 'MIT'],
    ],
  },
  {
    id: 'desarrollo',
    titulo: 'Herramientas de desarrollo',
    columnas: COL_TEC,
    filas: [
      [L('Vite', 'https://vite.dev/'), '5.4.21', 'MIT'],
      [L('@vitejs/plugin-react', 'https://github.com/vitejs/vite-plugin-react'), '4.7.0', 'MIT'],
      [L('Nodemon', 'https://nodemon.io/'), '3.1.14', 'MIT'],
      [L('Ejecutor de pruebas de Node.js (node --test)', 'https://nodejs.org/api/test.html'), 'Incluido en Node.js', 'MIT (parte de Node.js)'],
    ],
    nota: 'Estas herramientas contribuyen a la compilación, mantenimiento y verificación del aplicativo. No se distribuyen a los usuarios finales.',
  },
  {
    id: 'otras-licencias',
    titulo: 'Dependencias transitivas con licencia distinta de MIT',
    columnas: ['Paquete', 'Versión', 'Licencia', 'Dónde se usa'],
    filas: [
      [npm('caniuse-lite'), '1.0.30001810', 'CC BY 4.0', 'Frontend, desarrollo'],
      [npm('baseline-browser-mapping'), '2.11.25', 'Apache 2.0', 'Frontend, desarrollo'],
      [npm('source-map-js'), '1.2.4', 'BSD 3-Clause', 'Frontend, desarrollo'],
      [[npm('electron-to-chromium'), ', ', npm('lru-cache'), ', ', npm('picocolors'), ', ', npm('semver', 'semver 6.3.1'), ', ', npm('yallist')], 'Ver package-lock.json', 'ISC', 'Frontend, desarrollo'],
      [npm('dotenv'), '16.6.1', 'BSD 2-Clause', 'Backend, producción'],
      [[npm('buffer-equal-constant-time'), ', ', npm('qs')], '1.0.1 y 6.16.1', 'BSD 3-Clause', 'Backend, producción'],
      [npm('ecdsa-sig-formatter'), '1.0.11', 'Apache 2.0', 'Backend, producción'],
      [npm('nodemailer'), '10.2.1', 'MIT-0', 'Backend, producción'],
      [npm('pako'), '1.0.11', 'MIT y Zlib', 'Backend, producción'],
      [npm('tslib'), '2.8.1', '0BSD (Zero-Clause BSD)', 'Backend, producción'],
      [[npm('inherits'), ', ', npm('once'), ', ', npm('pg-int8'), ', ', npm('semver', 'semver 7.8.5'), ', ', npm('setprototypeof'), ', ', npm('split2'), ', ', npm('wrappy')], 'Ver package-lock.json', 'ISC', 'Backend, producción'],
      [npm('minimatch'), '10.2.6', 'Blue Oak Model License 1.0.0', 'Backend, desarrollo'],
      [[npm('anymatch'), ', ', npm('glob-parent'), ', ', npm('ignore-by-default'), ', ', npm('touch')], 'Ver package-lock.json', 'ISC', 'Backend, desarrollo'],
      [npm('png-js'), '1.1.0', 'MIT (según el registro de npm; el package-lock.json no declara el campo license)', 'Backend, producción'],
    ],
    nota: 'Inventario del 1 de diciembre de 2026: el frontend registra 114 paquetes (9 de producción) y el backend 197 (171 de producción u opcionales). Las licencias de esta tabla provienen del package-lock.json; el texto original de cada licencia se contrastará con los archivos LICENSE instalados. Un paquete sin campo license en el lock (como png-js) se contrasta con el registro de npm y, si tampoco allí consta, se registra como pendiente de verificación, no como carente de licencia.',
  },
]

export const LICENCIAS_RESUMEN = [
  { nombre: 'MIT', url: 'https://opensource.org/license/mit', texto: 'permite utilizar, modificar y distribuir software conservando los avisos correspondientes.' },
  { nombre: 'MIT-0', url: 'https://opensource.org/license/mit-0', texto: 'licencia permisiva sin el requisito habitual de atribución de MIT.' },
  { nombre: 'Apache 2.0', url: 'https://www.apache.org/licenses/LICENSE-2.0', texto: 'permite el uso, modificación y distribución conforme a sus condiciones y avisos legales.' },
  { nombre: 'ISC', url: 'https://opensource.org/license/isc-license-txt', texto: 'permite utilizar, modificar y distribuir software conservando sus avisos.' },
  { nombre: 'BSD 2-Clause', url: 'https://opensource.org/license/bsd-2-clause', texto: 'permite reutilizar y distribuir software conservando los avisos de derechos de autor.' },
  { nombre: 'BSD 3-Clause', url: 'https://opensource.org/license/bsd-3-clause', texto: 'como la de 2 cláusulas, y además restringe el uso de los nombres de sus autores para promocionar productos derivados.' },
  { nombre: 'PostgreSQL License', url: 'https://www.postgresql.org/about/licence/', texto: 'licencia permisiva aplicable al motor de base de datos PostgreSQL.' },
  { nombre: 'Blue Oak Model License 1.0.0', url: 'https://blueoakcouncil.org/license/1.0.0', texto: 'licencia permisiva; aparece en una herramienta de desarrollo del backend.' },
  { nombre: 'Creative Commons Attribution 4.0', url: 'https://creativecommons.org/licenses/by/4.0/', texto: 'exige reconocer a los autores; aparece en datos de una herramienta de desarrollo del frontend (caniuse-lite).' },
  { nombre: 'Zero-Clause BSD', url: 'https://opensource.org/license/0bsd', texto: 'licencia permisiva sin requisito de conservar avisos.' },
  { nombre: 'Zlib', url: 'https://opensource.org/license/zlib', texto: 'licencia permisiva; aparece junto con MIT en el paquete pako.' },
]

export const LICENCIAS_TERCEROS = {
  intro: 'Las dependencias utilizadas en GoldMetals incluyen componentes distribuidos bajo licencias como las siguientes:',
  cierre: [
    'Cada componente conserva las autorizaciones, restricciones, condiciones de distribución y avisos de derechos de autor de su licencia original.',
    'La información resumida en esta sección no reemplaza los textos originales de las licencias.',
  ],
}

export const TIPOGRAFIAS = {
  parrafos: [
    'La interfaz de GoldMetals declara la familia tipográfica Poppins, seguida de las fuentes del sistema (Segoe UI, system-ui y sans-serif). GoldMetals no incluye ni descarga archivos de fuentes de terceros: Poppins se muestra solo en los dispositivos que ya la tengan instalada y, si no, se usa la fuente del sistema. Poppins se distribuye bajo la SIL Open Font License 1.1.',
    'Los nombres comerciales, logotipos y demás elementos pertenecientes a terceros conservan los derechos de sus respectivos titulares. Su presencia en el aplicativo no implica una transferencia de propiedad, patrocinio o afiliación comercial con GoldMetals.',
    'El logotipo de M&M Metals Gold S.A.S. es identidad visual de la empresa.',
  ],
  fuentes: [
    { texto: 'Poppins (SIL Open Font License 1.1)', url: 'https://github.com/google/fonts/blob/main/ofl/poppins/OFL.txt' },
    { texto: 'Google Fonts', url: 'https://fonts.google.com/' },
  ],
}

export const SERVICIOS = {
  intro: 'Según el código actual, GoldMetals se apoya en los siguientes servicios externos.',
  lista: [
    { nombre: 'Supabase (PostgreSQL)', uso: 'Alojamiento de la base de datos (backend).', terminos: { texto: 'Términos de Supabase', url: 'https://supabase.com/terms' } },
    { nombre: 'Correo SMTP (Gmail)', uso: 'Envío de correos de confirmación y recuperación de contraseña (backend). La configuración de ejemplo usa smtp.gmail.com.', terminos: { texto: 'Términos de Google', url: 'https://policies.google.com/terms' } },
    { nombre: 'Gold API (api.gold-api.com)', uso: 'Precio internacional del oro (XAU), consultado desde el frontend y el backend.', terminos: { texto: 'Sitio de Gold API', url: 'https://gold-api.com/' }, nota: `Condiciones de uso: ${PENDIENTE}.` },
    { nombre: 'Open Exchange Rates API (open.er-api.com)', uso: 'Tasa de cambio del dólar (frontend).', terminos: { texto: 'Términos de ExchangeRate-API', url: 'https://www.exchangerate-api.com/terms' }, nota: 'Su endpoint de acceso abierto indica que requiere atribución a exchangerate-api.com (https://www.exchangerate-api.com/docs/free).' },
    { nombre: 'currency-api en jsDelivr (cdn.jsdelivr.net)', uso: 'Fuente de respaldo para la tasa del dólar cuando falla la principal (frontend).', terminos: { texto: 'Repositorio y licencia de currency-api', url: 'https://github.com/fawazahmed0/exchange-api' }, nota: 'El repositorio publica su LICENSE bajo CC0 1.0 Universal (dedicación al dominio público).' },
    { nombre: 'Datos Abiertos Colombia (datos.gov.co)', uso: 'Tasa representativa del mercado (TRM) y división político-administrativa (DIVIPOLA, DANE), consultadas desde el backend.', terminos: { texto: 'Portal de Datos Abiertos Colombia', url: 'https://www.datos.gov.co/' }, nota: `Licencia de los conjuntos de datos: ${PENDIENTE}.` },
    { nombre: 'REST Countries (restcountries.com)', uso: 'Listado de países para los formularios (frontend).', terminos: { texto: 'REST Countries', url: 'https://restcountries.com/' }, nota: `El código del proyecto se distribuye bajo Mozilla Public License 2.0 (https://github.com/apilayer/restcountries/blob/master/LICENSE). Licencia de los datos: ${PENDIENTE}.` },
    { nombre: 'Cloudflare Turnstile', uso: 'Desafío de seguridad en el inicio de sesión. Solo se activa cuando está configurada la clave del sitio (frontend y backend).', terminos: { texto: 'Documentación de Cloudflare Turnstile', url: 'https://developers.cloudflare.com/turnstile/' }, nota: `Términos de servicio aplicables: ${PENDIENTE}.` },
  ],
  cierre: 'El funcionamiento de estos servicios está sujeto a los términos, políticas y condiciones de sus proveedores. La licencia de una biblioteca de integración no reemplaza las condiciones del servicio correspondiente.',
}

export const RECONOCIMIENTOS = [
  'GoldMetals reconoce y agradece el trabajo de los desarrolladores, autores, comunidades de código abierto y proveedores tecnológicos que contribuyen, directa o indirectamente, a las herramientas utilizadas en el aplicativo.',
  'La incorporación de estas tecnologías no implica que sus autores o proveedores participen directamente en el desarrollo, administración o comercialización de GoldMetals.',
]

export const CONSULTA = [
  'La información podrá actualizarse cuando se incorporen, sustituyan o eliminen tecnologías, dependencias, servicios o recursos.',
  'En caso de diferencias entre esta descripción y el texto original de una licencia de terceros, prevalecerán las condiciones de la licencia correspondiente.',
  'Las versiones y licencias deberán contrastarse con los archivos package-lock.json actuales antes de cada publicación.',
]
