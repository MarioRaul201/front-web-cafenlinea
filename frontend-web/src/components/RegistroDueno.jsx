import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import ErrorCampo from './ErrorCampo'
import { getEscuelas } from '../services/api'
import { PASSWORD_MIN, estadoCampo, validarCuenta } from '../utils/validacion'

const OTRA = '__otra__'

const vacio = {
  nombre: '',
  correo: '',
  password: '',
  confirmar: '',
  nombreNegocio: '',
  nombreCafeteria: '',
  ubicacion: '',
  escuelaId: '',
  nombreEscuela: '',
  ciudadEscuela: '',
}

const validar = (form) => {
  const errores = validarCuenta(form)
  if (form.confirmar !== form.password) errores.confirmar = 'Las contraseñas no coinciden.'
  if (!form.nombreNegocio.trim()) errores.nombreNegocio = 'Escribe el nombre de tu negocio.'
  if (!form.nombreCafeteria.trim()) errores.nombreCafeteria = 'Escribe el nombre de tu cafetería.'
  if (!form.escuelaId) errores.escuelaId = 'Elige la escuela donde está la cafetería.'
  if (form.escuelaId === OTRA) {
    if (!form.nombreEscuela.trim()) errores.nombreEscuela = 'Escribe el nombre de la escuela.'
    if (!form.ciudadEscuela.trim()) errores.ciudadEscuela = 'Escribe la ciudad.'
  }
  return errores
}

// Registro público para dueños: crea su cuenta, su negocio y su primera cafetería.
// Los vendedores no se registran aquí: el dueño les crea la cuenta desde el panel.
export const RegistroDueno = ({ onRegistrar, onVolver }) => {
  const [form, setForm] = useState(vacio)
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [escuelas, setEscuelas] = useState([])
  const [cargandoEscuelas, setCargandoEscuelas] = useState(true)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    getEscuelas()
      .then((lista) => {
        setEscuelas(lista)
        setForm((f) => ({ ...f, escuelaId: f.escuelaId || lista[0]?.id || OTRA }))
      })
      .catch(() => setForm((f) => ({ ...f, escuelaId: f.escuelaId || OTRA })))
      .finally(() => setCargandoEscuelas(false))
  }, [])

  const set = (campo) => (event) => {
    const { value } = event.target
    setForm((f) => ({ ...f, [campo]: value }))
    setErrores((e) => (e[campo] ? { ...e, [campo]: undefined } : e))
  }

  const esOtra = form.escuelaId === OTRA
  const attrs = (campo) => estadoCampo(errores, campo)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const encontrados = validar(form)
    setErrores(encontrados)
    setError(null)
    if (Object.keys(encontrados).length > 0) return

    setEnviando(true)
    try {
      await onRegistrar({
        dueno: { nombre: form.nombre.trim(), correo: form.correo.trim(), password: form.password },
        nombreNegocio: form.nombreNegocio.trim(),
        nombreCafeteria: form.nombreCafeteria.trim(),
        ubicacion: form.ubicacion.trim(),
        ...(esOtra
          ? { nombreEscuela: form.nombreEscuela.trim(), ciudadEscuela: form.ciudadEscuela.trim() }
          : { escuelaId: form.escuelaId }),
      })
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }

  return (
    <form className="login-card registro-card" onSubmit={handleSubmit} noValidate>
      <h2 className="login-title">Registra tu cafetería</h2>
      <p className="login-sub">
        Crea tu cuenta de dueño. Después podrás dar de alta a tus vendedores desde el panel.
      </p>
      <p className="nota-requeridos">
        Los campos con <span className="requerido" aria-hidden="true" /> son obligatorios.
      </p>

      {error && (
        <div className="alerta alerta-error" role="alert">
          {error}
        </div>
      )}

      <fieldset className="registro-seccion">
        <legend className="registro-legend">Tus datos</legend>
        <div className="form-grid">
          <label className="campo campo-ancho">
            <span className="campo-label requerido">Nombre completo</span>
            <input
              className="input"
              value={form.nombre}
              onChange={set('nombre')}
              autoComplete="name"
              placeholder="Ej. Ana López"
              autoFocus
              {...attrs('nombre')}
            />
            <ErrorCampo id="error-nombre" mensaje={errores.nombre} />
          </label>
          <label className="campo campo-ancho">
            <span className="campo-label requerido">Correo</span>
            <input
              type="email"
              className="input"
              value={form.correo}
              onChange={set('correo')}
              autoComplete="email"
              placeholder="correo@ejemplo.com"
              {...attrs('correo')}
            />
            <ErrorCampo id="error-correo" mensaje={errores.correo} />
          </label>
          <label className="campo">
            <span className="campo-label requerido">Contraseña</span>
            <input
              type="password"
              className="input"
              value={form.password}
              onChange={set('password')}
              autoComplete="new-password"
              placeholder={`Mínimo ${PASSWORD_MIN} caracteres`}
              {...attrs('password')}
            />
            <ErrorCampo id="error-password" mensaje={errores.password} />
          </label>
          <label className="campo">
            <span className="campo-label requerido">Confirma la contraseña</span>
            <input
              type="password"
              className="input"
              value={form.confirmar}
              onChange={set('confirmar')}
              autoComplete="new-password"
              placeholder="Repite la contraseña"
              {...attrs('confirmar')}
            />
            <ErrorCampo id="error-confirmar" mensaje={errores.confirmar} />
          </label>
        </div>
      </fieldset>

      <fieldset className="registro-seccion">
        <legend className="registro-legend">Tu cafetería</legend>
        <div className="form-grid">
          <label className="campo">
            <span className="campo-label requerido">Nombre del negocio</span>
            <input
              className="input"
              value={form.nombreNegocio}
              onChange={set('nombreNegocio')}
              placeholder="Ej. Latosos"
              {...attrs('nombreNegocio')}
            />
            <ErrorCampo id="error-nombreNegocio" mensaje={errores.nombreNegocio} />
          </label>
          <label className="campo">
            <span className="campo-label requerido">Nombre de la cafetería</span>
            <input
              className="input"
              value={form.nombreCafeteria}
              onChange={set('nombreCafeteria')}
              placeholder="Ej. Latosos Biblioteca"
              {...attrs('nombreCafeteria')}
            />
            <ErrorCampo id="error-nombreCafeteria" mensaje={errores.nombreCafeteria} />
          </label>
          <label className="campo campo-ancho">
            <span className="campo-label">Ubicación en el campus</span>
            <input
              className="input"
              value={form.ubicacion}
              onChange={set('ubicacion')}
              placeholder="Ej. Edificio B, planta baja"
            />
          </label>
          <label className="campo campo-ancho">
            <span className="campo-label requerido">Escuela</span>
            <select
              className="input"
              value={form.escuelaId}
              onChange={set('escuelaId')}
              disabled={cargandoEscuelas}
              {...attrs('escuelaId')}
            >
              {cargandoEscuelas && <option value="">Cargando escuelas…</option>}
              {escuelas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre} · {e.ciudad}
                </option>
              ))}
              {!cargandoEscuelas && <option value={OTRA}>Otra escuela (no está en la lista)</option>}
            </select>
            <ErrorCampo id="error-escuelaId" mensaje={errores.escuelaId} />
          </label>
          {esOtra && (
            <>
              <label className="campo">
                <span className="campo-label requerido">Nombre de la escuela</span>
                <input className="input" value={form.nombreEscuela} onChange={set('nombreEscuela')} {...attrs('nombreEscuela')} />
                <ErrorCampo id="error-nombreEscuela" mensaje={errores.nombreEscuela} />
              </label>
              <label className="campo">
                <span className="campo-label requerido">Ciudad</span>
                <input className="input" value={form.ciudadEscuela} onChange={set('ciudadEscuela')} {...attrs('ciudadEscuela')} />
                <ErrorCampo id="error-ciudadEscuela" mensaje={errores.ciudadEscuela} />
              </label>
            </>
          )}
        </div>
      </fieldset>

      <div className="alerta alerta-info">
        Tu negocio quedará en revisión. Puedes preparar tu menú desde ya, pero los alumnos verán tu
        cafetería en la app cuando la plataforma la apruebe.
      </div>

      <button type="submit" className="boton boton-primario boton-bloque" disabled={enviando}>
        {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
      </button>
      <p className="login-cambio">
        ¿Ya tienes cuenta?{' '}
        <button type="button" className="boton boton-texto" onClick={onVolver}>
          Inicia sesión
        </button>
      </p>
    </form>
  )
}

RegistroDueno.propTypes = {
  onRegistrar: PropTypes.func.isRequired,
  onVolver: PropTypes.func.isRequired,
}

export default RegistroDueno
