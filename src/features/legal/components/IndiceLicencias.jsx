// Índice de navegación por anclas (#id). En computador queda al lado; en móvil va sobre el contenido.
export default function IndiceLicencias({ secciones }) {
  return (
    <nav className="legal-indice" aria-label="Contenido de la página">
      <p className="legal-indice-titulo">Contenido</p>
      <ol>
        {secciones.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`}>{s.titulo}</a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
