import { Link } from 'react-router-dom'

import { useAuth } from '@/shared/hooks/useAuth.js'
import TablaLicencias from '../components/TablaLicencias.jsx'
import IndiceLicencias from '../components/IndiceLicencias.jsx'
import {
  ANIO,
  CONSULTA,
  FECHA_ACTUALIZACION,
  GENERAL,
  LICENCIAS_RESUMEN,
  LICENCIAS_TERCEROS,
  NOMBRE_EMPRESA,
  PROPIEDAD_INTELECTUAL,
  RECONOCIMIENTOS,
  SECCIONES,
  SERVICIOS,
  TABLAS,
  TECNOLOGIAS_INTRO,
  TIPOGRAFIAS,
  URL_AVISOS_TERCEROS,
} from '../data/licencias.js'

// Enlace externo: abre en pestaña nueva sin enviar referrer (la app ya usa Referrer-Policy: no-referrer).
const Externo = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
)

// Convierte las direcciones http(s) que aparezcan dentro de un texto en enlaces externos clicables.
const ConEnlaces = ({ texto }) =>
  texto.split(/(https?:\/\/[^\s)]+)/g).map((trozo, i) =>
    i % 2 === 1 ? <Externo key={i} href={trozo}>{trozo}</Externo> : trozo,
  )

const Parrafos = ({ textos }) => textos.map((t) => <p key={t}>{t}</p>)

// Página pública e independiente: no usa LayoutApp ni Sidebar y no requiere sesión.
// Solo lee si hay sesión para decidir a dónde vuelve el enlace; no toca el token ni el usuario guardados.
export default function Licencias() {
  const { haySesion } = useAuth()
  const destinoVolver = haySesion ? '/dashboard' : '/'

  return (
    <div className="legal">
      <header className="legal-cab">
        <div className="legal-cab-in">
          <Link to={destinoVolver} className="legal-volver">
            ← {haySesion ? 'Volver al dashboard' : 'Volver al inicio'}
          </Link>
          <h1>Licencias y reconocimientos</h1>
          <p className="legal-sub">Conoce las tecnologías, licencias y recursos que hacen posible GoldMetals.</p>
          <p className="legal-meta">
            <strong>GoldMetals — {NOMBRE_EMPRESA}</strong> · Última actualización: {FECHA_ACTUALIZACION}
          </p>
        </div>
      </header>

      <div className="legal-cuerpo">
        <IndiceLicencias secciones={SECCIONES} />

        <main className="legal-contenido" id="contenido">
          <section id="general" aria-labelledby="general-t">
            <h2 id="general-t">1. Información general</h2>
            <Parrafos textos={GENERAL} />
          </section>

          <section id="propiedad-intelectual" aria-labelledby="propiedad-intelectual-t">
            <h2 id="propiedad-intelectual-t">2. Propiedad intelectual</h2>
            <Parrafos textos={PROPIEDAD_INTELECTUAL} />
          </section>

          <section id="tecnologias" aria-labelledby="tecnologias-t">
            <h2 id="tecnologias-t">3. Tecnologías y componentes de software</h2>
            <p>{TECNOLOGIAS_INTRO}</p>
            {TABLAS.map((t) => (
              <TablaLicencias key={t.id} {...t} />
            ))}
          </section>

          <section id="licencias-terceros" aria-labelledby="licencias-terceros-t">
            <h2 id="licencias-terceros-t">4. Licencias de software de terceros</h2>
            <p>{LICENCIAS_TERCEROS.intro}</p>
            <ul className="legal-lista">
              {LICENCIAS_RESUMEN.map((l) => (
                <li key={l.nombre}>
                  <Externo href={l.url}><strong>{l.nombre}</strong></Externo>: {l.texto}
                </li>
              ))}
            </ul>
            <Parrafos textos={LICENCIAS_TERCEROS.cierre} />
            <p>
              <a href={URL_AVISOS_TERCEROS} target="_blank" rel="noopener noreferrer">
                Consultar avisos legales de terceros
              </a>
            </p>
          </section>

          <section id="tipografias" aria-labelledby="tipografias-t">
            <h2 id="tipografias-t">5. Tipografías y recursos visuales</h2>
            <Parrafos textos={TIPOGRAFIAS.parrafos} />
            <p>Fuentes oficiales:</p>
            <ul className="legal-lista">
              {TIPOGRAFIAS.fuentes.map((f) => (
                <li key={f.url}><Externo href={f.url}>{f.texto}</Externo></li>
              ))}
            </ul>
          </section>

          <section id="servicios" aria-labelledby="servicios-t">
            <h2 id="servicios-t">6. Servicios y plataformas externas</h2>
            <p>{SERVICIOS.intro}</p>
            <ul className="legal-lista">
              {SERVICIOS.lista.map((s) => (
                <li key={s.nombre}>
                  <strong>{s.nombre}:</strong> <ConEnlaces texto={s.uso} />
                  {s.terminos && <> <Externo href={s.terminos.url}>{s.terminos.texto}</Externo>.</>}
                  {s.nota && <> <ConEnlaces texto={s.nota} /></>}
                </li>
              ))}
            </ul>
            <p>{SERVICIOS.cierre}</p>
          </section>

          <section id="reconocimientos" aria-labelledby="reconocimientos-t">
            <h2 id="reconocimientos-t">7. Reconocimientos</h2>
            <Parrafos textos={RECONOCIMIENTOS} />
          </section>

          <section id="consulta" aria-labelledby="consulta-t">
            <h2 id="consulta-t">8. Consulta y actualización de licencias</h2>
            <Parrafos textos={CONSULTA} />
          </section>

          <footer className="legal-pie">
            <p><strong>GoldMetals — {NOMBRE_EMPRESA}</strong></p>
            <p>© {ANIO} GoldMetals. Los derechos sobre los componentes originales y de terceros corresponden a sus respectivos titulares.</p>
          </footer>
        </main>
      </div>
    </div>
  )
}
