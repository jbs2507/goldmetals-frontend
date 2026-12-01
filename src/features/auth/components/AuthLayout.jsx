import { Link } from 'react-router-dom'

const logoDark = '/logo-dark.png'
const logoGold = '/logo-gold.png'

export default function AuthLayout({ titulo, subtitulo, children, pie }) {
  return (
    <div className="auth">
      <div className="auth-lado">
        <img className="lgl" src={logoDark} alt="Gold Metals App" />
        <img className="lgd" src={logoDark} alt="Gold Metals App" />
        <h2>Un sistema, toda tu operación</h2>
        <p>Donde tu oro y tus materiales polimetálicos cobran forma.</p>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h1>{titulo}</h1>
          <p className="s">{subtitulo}</p>
          {children}
          {pie && <div className="auth-pie">{pie}</div>}
          <footer className="auth-legal">
            <Link to="/licencias">Licencias y reconocimientos</Link>
          </footer>
        </div>
      </div>
    </div>
  )
}