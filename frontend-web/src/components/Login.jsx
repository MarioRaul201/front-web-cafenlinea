import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { IconArrowLeft, IconBox, IconChart, IconClipboard, IconCoffee, IconStore } from './Icons'
import RegistroDueno from './RegistroDueno'
import RecuperarPassword from './RecuperarPassword'
import CampoPassword from './CampoPassword'
import { navegar } from '../utils/navegacion'

// Cómo funciona el registro de un dueño, para el panel lateral
const PASOS_REGISTRO = [
  { titulo: 'Envía tu solicitud', texto: 'Con los datos de tu cafetería y tu cuenta de dueño.' },
  { titulo: 'Prepara todo', texto: 'Sube tu menú y da de alta a tus vendedores mientras la revisamos.' },
  { titulo: 'Empieza a vender', texto: 'Cuando la aprobemos, los alumnos la verán en la app y podrán pedir.' },
]

const ir = (ruta) => navegar(ruta)

/**
 * Pantallas de acceso con el panel lateral de la marca.
 * modo: 'entrar' (inicio de sesión), 'registro' (alta de un dueño) o 'recuperar' (contraseña).
 */
export const Login = ({ modo = 'entrar', onLogin, onRegistrar, avisoInicial = null }) => {
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(avisoInicial)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [modo])

  useEffect(() => {
    setAviso(avisoInicial)
  }, [avisoInicial])

  // Al volver del registro o de recuperar la contraseña se trae el correo escrito
  const volverAEntrar = (correoEscrito) => {
    if (correoEscrito) setCorreo(correoEscrito)
    setPassword('')
    setError(null)
    ir('entrar')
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
        <a href="/" className="brand brand-light" tabIndex={-1}>
          <span className="brand-mark">
            <IconCoffee size={22} />
          </span>
          <span className="brand-name">Cafe Online</span>
        </a>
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
              Recibe los pedidos que los alumnos hacen desde la app, prepáralos a tiempo y mantén tu menú
              al día.
            </p>
            <ul className="login-features">
              <li>
                <IconClipboard size={18} /> Pedidos en vivo, por hora de recogida
              </li>
              <li>
                <IconBox size={18} /> Menú, existencias y platillos agotados
              </li>
              <li>
                <IconChart size={18} /> Ventas, hora pico y lo más vendido
              </li>
              <li>
                <IconStore size={18} /> Todas las cafeterías de tu negocio
              </li>
            </ul>
          </div>
        )}
        <p className="login-aside-foot">Para dueños y vendedores de cafetería</p>
      </section>

      <main className="login-main">
        <a href="/" className="login-volver con-icono">
          <IconArrowLeft size={16} /> Volver al inicio
        </a>
        {modo === 'registro' ? (
          <RegistroDueno onRegistrar={onRegistrar} onVolver={volverAEntrar} />
        ) : modo === 'recuperar' ? (
          <RecuperarPassword
            correoInicial={correo}
            onVolver={volverAEntrar}
            onListo={(correoListo) => {
              setAviso('Listo. Inicia sesión con tu contraseña nueva.')
              volverAEntrar(correoListo)
            }}
          />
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

            {aviso && !error && (
              <div className="alerta alerta-info" role="status">
                {aviso}
              </div>
            )}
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
              <span className="campo-label-fila">
                <span className="campo-label requerido">Contraseña</span>
                <a href="/recuperar" className="enlace-suave campo-link">
                  ¿La olvidaste?
                </a>
              </span>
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
              <a href="/registro" className="boton boton-texto">
                Regístrala
              </a>
            </p>
          </form>
        )}
      </main>
    </div>
  )
}

Login.propTypes = {
  modo: PropTypes.oneOf(['entrar', 'registro', 'recuperar']),
  onLogin: PropTypes.func.isRequired,
  onRegistrar: PropTypes.func.isRequired,
  avisoInicial: PropTypes.string,
}

export default Login
