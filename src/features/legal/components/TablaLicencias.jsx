// Tabla de tecnologías / licencias. Si no cabe en pantallas angostas, se desplaza dentro de su propio contenedor.
export default function TablaLicencias({ id, titulo, columnas, filas, nota }) {
  const idTitulo = `${id}-titulo`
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
              <tr key={`${fila[0]}-${i}`}>
                {fila.map((celda, j) => (
                  j === 0 ? <th key={j} scope="row">{celda}</th> : <td key={j}>{celda}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {nota && <p className="legal-nota">{nota}</p>}
    </div>
  )
}
