import { URL_LICENCIA } from '../data/licencias.js'

// Enlace externo: pestaña nueva y sin referrer.
const Externo = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
)

// Una celda puede ser texto, un enlace {t, url} o una lista de ambos.
function Celda({ valor }) {
  if (Array.isArray(valor)) return valor.map((v, i) => <Celda key={i} valor={v} />)
  if (valor && typeof valor === 'object') return <Externo href={valor.url}>{valor.t}</Externo>
  return valor
}

// Tabla de tecnologías / licencias. Si no cabe en pantallas angostas, se desplaza dentro de su propio contenedor.
// Cada tecnología enlaza a su sitio oficial (o a su página en npm) y cada licencia conocida, a su texto.
export default function TablaLicencias({ id, titulo, columnas, filas, nota }) {
  const idTitulo = `${id}-titulo`
  const colLicencia = columnas.indexOf('Licencia')
  return (
    <div className="legal-tabla">
      <h3 id={idTitulo}>{titulo}</h3>
      {/* tabIndex=0 permite desplazar la tabla con el teclado */}
      <div className="legal-tabla-scroll" role="region" aria-labelledby={idTitulo} tabIndex={0}>
        <table>
          <thead>
            <tr>
              {columnas.map((c) => (
                <th key={c} scope="col">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, i) => (
              <tr key={i}>
                {fila.map((celda, j) => {
                  const url = j === colLicencia && typeof celda === 'string' ? URL_LICENCIA[celda] : null
                  const contenido = url ? <Externo href={url}>{celda}</Externo> : <Celda valor={celda} />
                  return j === 0 ? <th key={j} scope="row">{contenido}</th> : <td key={j}>{contenido}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {nota && <p className="legal-nota">{nota}</p>}
    </div>
  )
}
