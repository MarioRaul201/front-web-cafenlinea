import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import ErrorCampo from './ErrorCampo'
import CampoPassword from './CampoPassword'
import CampoEscuela from './CampoEscuela'
import { datosEscuela, escuelaVacia, validarEscuela } from '../utils/escuela'
import { IconCoffee, IconSend } from './Icons'
import { PASSWORD_MIN, estadoCampo, validarCuenta } from '../utils/validacion'
import { limpiar } from '../utils/texto'

const vacio = {
  nombreNegocio: '',
  nombreCafeteria: '',
  ubicacion: '',
  escuela: escuelaVacia,
  nombre: '',
  correo: '',
  password: '',
  confirmar: '',
}

const validar = (form) => {
  const errores = { ...validarCuenta(form) }
  if (!form.nombre.trim()) errores.nombre = 'Escribe tu nombre.'
  if (form.confirmar !== form.password) errores.confirmar = 'Las contraseñas no coinciden.'
  if (!form.nombreNegocio.trim()) errores.nombreNegocio = 'Escribe el nombre de tu negocio.'
  const escuela = validarEscuela(form.escuela)
  if (escuela.escuela) errores.escuela = escuela.escuela
  if (escuela.ciudad) errores.ciudad = escuela.ciudad
  return errores
}

// Registro público para dueños: manda la solicitud de su negocio (queda en revisión),
// crea su primera cafetería y su cuenta. Los vendedores no se registran aquí: el dueño
// les crea la cuenta desde el panel.
export const RegistroDueno = ({ onRegistrar, onVolver }) => {
  const [form, setForm] = useState(vacio)
  const [errores, setErrores] = useState({})
  const [correoDuplicado, setCorreoDuplicado] = useState(false)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [intentos, setIntentos] = useState(0)
  const formRef = useRef(null)

  // Tras un envío con errores, el cursor va al primer campo que hay que corregir
  useEffect(() => {
    if (intentos === 0) return
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [intentos])

  const quitarError = (...campos) =>
    setErrores((e) => (campos.some((c) => e[c]) ? { ...e, ...Object.fromEntries(campos.map((c) => [c, undefined])) } : e))

  const set = (campo) => (event) => {
    const { value } = event.target
    setForm((f) => ({ ...f, [campo]: value }))
    quitarError(campo)
    if (campo === 'correo') setCorreoDuplicado(false)
  }

  const cambiarEscuela = (cambio) => {
    setForm((f) => ({ ...f, escuela: cambio(f.escuela) }))
    quitarError('escuela', 'ciudad')
  }

  const attrs = (campo) => estadoCampo(errores, campo)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const encontrados = validar(form)
    setErrores(encontrados)
    setCorreoDuplicado(false)
    setError(null)
    if (Object.values(encontrados).some(Boolean)) {
      setIntentos((n) => n + 1)
      return
    }

    const nombreNegocio = limpiar(form.nombreNegocio)
    setEnviando(true)
    try {
      await onRegistrar({
        dueno: { nombre: limpiar(form.nombre), correo: form.correo.trim(), password: form.password },
        nombreNegocio,
        // Si no escribe otro nombre, la cafetería se llama como el negocio
        nombreCafeteria: limpiar(form.nombreCafeteria) || nombreNegocio,
        ubicacion: limpiar(form.ubicacion),
        ...datosEscuela(form.escuela),
      })
    } catch (err) {
      if (err.code === 'CORREO_DUPLICADO') {
        setCorreoDuplicado(true)
        setErrores((e) => ({ ...e, correo: 'duplicado' }))
        setIntentos((n) => n + 1)
      } else {
        setError(err.message)
      }
      setEnviando(false)
    }
  }

  return (
    <form ref={formRef} className="login-card registro-card" onSubmit={handleSubmit} noValidate>
      <div className="brand login-brand-mobile">
        <span className="brand-mark">
          <IconCoffee size={22} />
        </span>
        <span className="brand-name">Cafe Online</span>
      </div>
      <h2 className="login-title">Registra tu cafetería</h2>
      <p className="login-sub">
        Recibe pedidos de los alumnos desde la app. Revisamos cada solicitud antes de publicar la cafetería.
      </p>

      {error && (
        <div className="alerta alerta-error" role="alert">
          {error}
        </div>
      )}

      <fieldset className="registro-seccion">
        <legend className="registro-legend">
          <span className="registro-paso" aria-hidden="true">
            1
          </span>
          Tu cafetería
        </legend>
        <div className="form-grid">
          <label className="campo">
            <span className="campo-label requerido">Nombre del negocio</span>
            <input
              className="input"
              value={form.nombreNegocio}
              onChange={set('nombreNegocio')}
              placeholder="Ej. Café Latosos"
              autoComplete="organization"
              autoFocus
              {...attrs('nombreNegocio')}
            />
            <ErrorCampo id="error-nombreNegocio" mensaje={errores.nombreNegocio} />
          </label>
          <label className="campo">
            <span className="campo-label">Nombre de la cafetería</span>
            <input
              className="input"
              value={form.nombreCafeteria}
              onChange={set('nombreCafeteria')}
              placeholder={limpiar(form.nombreNegocio) || 'Ej. Latosos Biblioteca'}
              aria-describedby="ayuda-nombreCafeteria"
            />
            <span id="ayuda-nombreCafeteria" className="campo-sub">
              Como la verán los alumnos. Si lo dejas vacío, usamos el del negocio.
            </span>
          </label>

          <CampoEscuela
            valor={form.escuela}
            onChange={cambiarEscuela}
            errores={{ escuela: errores.escuela, ciudad: errores.ciudad }}
            etiqueta="Escuela donde está"
          />

          <label className="campo campo-ancho">
            <span className="campo-label">Ubicación en el campus</span>
            <input
              className="input"
              value={form.ubicacion}
              onChange={set('ubicacion')}
              placeholder="Ej. Edificio B, planta baja"
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="registro-seccion">
        <legend className="registro-legend">
          <span className="registro-paso" aria-hidden="true">
            2
          </span>
          Tu cuenta de dueño
        </legend>
        <div className="form-grid">
          <label className="campo campo-ancho">
            <span className="campo-label requerido">Tu nombre</span>
            <input
              className="input"
              value={form.nombre}
              onChange={set('nombre')}
              autoComplete="name"
              placeholder="Ej. Ana López"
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
            {correoDuplicado ? (
              <span id="error-correo" className="campo-error" role="alert">
                Este correo ya tiene una cuenta.{' '}
                <button type="button" className="enlace" onClick={() => onVolver(form.correo.trim())}>
                  Inicia sesión con él
                </button>
              </span>
            ) : (
              <ErrorCampo id="error-correo" mensaje={errores.correo} />
            )}
          </label>
          <label className="campo">
            <span className="campo-label requerido">Contraseña</span>
            <CampoPassword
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
            <CampoPassword
              value={form.confirmar}
              onChange={set('confirmar')}
              autoComplete="new-password"
              placeholder="Repítela"
              {...attrs('confirmar')}
            />
            <ErrorCampo id="error-confirmar" mensaje={errores.confirmar} />
          </label>
        </div>
      </fieldset>

      <div className="registro-nota">
        <strong>¿Qué sigue?</strong> Revisaremos tus datos y te contactaremos. Mientras tanto ya puedes
        preparar tu menú y dar de alta a tus vendedores; los alumnos verán tu cafetería cuando la aprobemos.
      </div>

      <button type="submit" className="boton boton-primario boton-bloque" disabled={enviando}>
        {enviando ? (
          'Enviando solicitud…'
        ) : (
          <>
            <IconSend size={17} /> Enviar solicitud
          </>
        )}
      </button>
      <p className="login-cambio">
        ¿Ya tienes cuenta?{' '}
        <button type="button" className="boton boton-texto" onClick={() => onVolver()}>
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
