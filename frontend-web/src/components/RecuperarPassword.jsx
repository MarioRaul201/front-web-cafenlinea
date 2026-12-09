import { useState } from 'react'
import PropTypes from 'prop-types'
import ErrorCampo from './ErrorCampo'
import CampoPassword from './CampoPassword'
import CodigoCorreo from './CodigoCorreo'
import { IconCoffee } from './Icons'
import { restablecerPassword, solicitarRecuperacionPassword } from '../services/api'
import { PASSWORD_MIN, codigoValido, correoValido, validarPasswordNueva } from '../utils/validacion'

// "¿Olvidaste tu contraseña?": se pide un código al correo y con él se pone una nueva
export const RecuperarPassword = ({ correoInicial = '', onListo, onVolver }) => {
  const [paso, setPaso] = useState('correo') // 'correo' | 'codigo'
  const [correo, setCorreo] = useState(correoInicial)
  const [codigo, setCodigo] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const pedirCodigo = async () => {
    try {
      await solicitarRecuperacionPassword(correo.trim())
      return true
    } catch (err) {
      setError(err.message)
      return false
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (enviando) return
    setError(null)

    if (paso === 'correo') {
      if (!correoValido(correo)) {
        setErrores({ correo: 'Escribe un correo válido, por ejemplo nombre@correo.com.' })
        return
      }
      setEnviando(true)
      if (await pedirCodigo()) {
        setPaso('codigo')
        setErrores({})
      }
      setEnviando(false)
      return
    }

    const encontrados = validarPasswordNueva(nueva, confirmar)
    if (!codigoValido(codigo)) encontrados.codigo = 'Escribe los 6 dígitos del código.'
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return
    setEnviando(true)
    try {
      await restablecerPassword(correo.trim(), codigo.trim(), nueva)
      onListo(correo.trim())
    } catch (err) {
      if (['CODIGO_INVALIDO', 'BAD_USER_INPUT'].includes(err.code) && /c[oó]digo/i.test(err.message)) {
        setErrores({ codigo: err.message })
      } else {
        setError(err.message)
      }
      setEnviando(false)
    }
  }

  return (
    <form className="login-card" onSubmit={handleSubmit} noValidate>
      <div className="brand login-brand-mobile">
        <span className="brand-mark">
          <IconCoffee size={22} />
        </span>
        <span className="brand-name">Cafe Online</span>
      </div>
      <h2 className="login-title">Recuperar contraseña</h2>
      <p className="login-sub">
        {paso === 'correo'
          ? 'Escribe el correo de tu cuenta y te mandamos un código de 6 dígitos.'
          : 'Escribe el código y tu contraseña nueva.'}
      </p>

      {error && (
        <div className="alerta alerta-error" role="alert">
          {error}
        </div>
      )}

      {paso === 'correo' ? (
        <label className="campo">
          <span className="campo-label requerido">Correo</span>
          <input
            type="email"
            className="input"
            value={correo}
            onChange={(e) => {
              setCorreo(e.target.value)
              setErrores({})
            }}
            autoComplete="email"
            placeholder="correo@ejemplo.com"
            autoFocus
            aria-invalid={errores.correo ? 'true' : undefined}
            aria-describedby={errores.correo ? 'error-correo-rec' : undefined}
          />
          <ErrorCampo id="error-correo-rec" mensaje={errores.correo} />
        </label>
      ) : (
        <>
          <CodigoCorreo
            mensaje={
              <>
                Si <strong>{correo.trim()}</strong> tiene una cuenta, le llegará un código en unos momentos.
              </>
            }
            codigo={codigo}
            onCodigo={(v) => {
              setCodigo(v)
              setErrores((e) => ({ ...e, codigo: undefined }))
            }}
            error={errores.codigo}
            cargando={enviando}
            onReenviar={async () => {
              setError(null)
              return pedirCodigo()
            }}
            onEditar={() => {
              setPaso('correo')
              setCodigo('')
              setError(null)
            }}
            textoEditar="Usar otro correo"
          />
          <label className="campo">
            <span className="campo-label requerido">Contraseña nueva</span>
            <CampoPassword
              value={nueva}
              onChange={(e) => {
                setNueva(e.target.value)
                setErrores((er) => ({ ...er, nueva: undefined }))
              }}
              autoComplete="new-password"
              placeholder={`Mínimo ${PASSWORD_MIN} caracteres`}
              aria-invalid={errores.nueva ? 'true' : undefined}
            />
            <ErrorCampo id="error-nueva-rec" mensaje={errores.nueva} />
          </label>
          <label className="campo">
            <span className="campo-label requerido">Confirma la contraseña nueva</span>
            <CampoPassword
              value={confirmar}
              onChange={(e) => {
                setConfirmar(e.target.value)
                setErrores((er) => ({ ...er, confirmar: undefined }))
              }}
              autoComplete="new-password"
              aria-invalid={errores.confirmar ? 'true' : undefined}
            />
            <ErrorCampo id="error-confirmar-rec" mensaje={errores.confirmar} />
          </label>
        </>
      )}

      <button type="submit" className="boton boton-primario boton-bloque" disabled={enviando}>
        {enviando ? 'Un momento…' : paso === 'correo' ? 'Enviar código' : 'Cambiar contraseña'}
      </button>
      <p className="login-cambio">
        ¿Ya la recordaste?{' '}
        <button type="button" className="boton boton-texto" onClick={() => onVolver(correo.trim())}>
          Inicia sesión
        </button>
      </p>
    </form>
  )
}

RecuperarPassword.propTypes = {
  correoInicial: PropTypes.string,
  onListo: PropTypes.func.isRequired,
  onVolver: PropTypes.func.isRequired,
}

export default RecuperarPassword
