import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { IconClipboard, IconCoffee, IconBox, IconStore } from './Icons'
import RegistroDueno from './RegistroDueno'
import CampoPassword from './CampoPassword'

// Cómo funciona el registro de un dueño, para el panel lateral
const PASOS_REGISTRO = [
  { titulo: 'Envía tu solicitud', texto: 'Con los datos de tu cafetería y tu cuenta de dueño.' },
  { titulo: 'Prepara todo', texto: 'Sube tu menú y da de alta a tus vendedores mientras la revisamos.' },
  { titulo: 'Empieza a vender', texto: 'Cuando la aprobemos, los alumnos la verán en la app y podrán pedir.' },
]

export const Login = ({ onLogin, onRegistrar, avisoInicial = null }) => {
  // 'entrar' muestra el inicio de sesión; 'registro', el alta de un dueño nuevo
  const [modo, setModo] = useState('entrar')
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  // Al cambiar entre entrar y registrarse se empieza desde arriba de la página
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [modo])

  // Al volver del registro (por ejemplo, si el correo ya tenía cuenta) se trae el correo
  const volverAEntrar = (correoRegistro) => {
    if (correoRegistro) setCorreo(correoRegistro)
    setPassword('')
    setError(null)
    setModo('entrar')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setEnviando(true)
    setError(null)
    try {
      await onLogin(correo.trim(), password)
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  return (
    <div className="login-page">
      <section className="login-aside" aria-hidden="true">
        <div className="brand brand-light">
          <span className="brand-mark">
            <IconCoffee size={22} />
          </span>
          <span className="brand-name">Cafe Online</span>
        </div>
        {modo === 'registro' ? (
          <div>
            <h1 className="login-aside-title">Vende en tu escuela sin filas</h1>
            <p className="login-aside-text">
              Los alumnos piden desde la app y pasan a recoger cuando su pedido está listo. Tú lo
              administras todo desde este panel.
            </p>
            <ol className="login-pasos">
              {PASOS_REGISTRO.map((paso, i) => (
                <li key={paso.titulo}>
                  <span className="login-paso-num">{i + 1}</span>
                  <span>
                    <strong>{paso.titulo}</strong>
                    <span className="login-paso-texto">{paso.texto}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div>
            <h1 className="login-aside-title">Panel de la cafetería</h1>
            <p className="login-aside-text">
              Recibe los pedidos que tus clientes hacen desde la app, prepáralos a tiempo y mantén tu
              menú al día.
            </p>
            <ul className="login-features">
              <li>
                <IconClipboard size={18} /> Pedidos en vivo, por hora de recogida
              </li>
              <li>
                <IconBox size={18} /> Menú, existencias y platillos agotados
              </li>
              <li>
                <IconStore size={18} /> Todas las cafeterías de tu negocio
              </li>
            </ul>
          </div>
        )}
        <p className="login-aside-foot">Para vendedores y dueños de cafetería</p>
      </section>

      <main className="login-main">
        {modo === 'registro' ? (
          <RegistroDueno onRegistrar={onRegistrar} onVolver={volverAEntrar} />
        ) : (
          <form className="login-card" onSubmit={handleSubmit}>
            <div className="brand login-brand-mobile">
              <span className="brand-mark">
                <IconCoffee size={22} />
              </span>
              <span className="brand-name">Cafe Online</span>
            </div>
            <h2 className="login-title">Inicia sesión</h2>
            <p className="login-sub">Entra con tu cuenta de dueño, o con la de vendedor que te creó el dueño.</p>

            {avisoInicial && !error && <div className="alerta alerta-info">{avisoInicial}</div>}
            {error && (
              <div className="alerta alerta-error" role="alert">
                {error}
              </div>
            )}

            <label className="campo">
              <span className="campo-label requerido">Correo</span>
              <input
                type="email"
                className="input"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                autoComplete="username"
                placeholder="correo@ejemplo.com"
                required
                autoFocus={!correo}
              />
            </label>

            <label className="campo">
              <span className="campo-label requerido">Contraseña</span>
              <CampoPassword
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Tu contraseña"
                required
                autoFocus={Boolean(correo)}
              />
            </label>

            <button type="submit" className="boton boton-primario boton-bloque" disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
            <p className="login-cambio">
              ¿Tienes una cafetería y aún no tienes cuenta?{' '}
              <button type="button" className="boton boton-texto" onClick={() => setModo('registro')}>
                Regístrala
              </button>
            </p>
          </form>
        )}
      </main>
    </div>
  )
}

Login.propTypes = {
  onLogin: PropTypes.func.isRequired,
  onRegistrar: PropTypes.func.isRequired,
  avisoInicial: PropTypes.string,
}

export default Login
