import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import ErrorCampo from './ErrorCampo'
import CampoPassword from './CampoPassword'
import CampoEscuela from './CampoEscuela'
import CodigoCorreo from './CodigoCorreo'
import { datosEscuela, escuelaVacia, validarEscuela } from '../utils/escuela'
import { IconArrowRight, IconCoffee, IconSend } from './Icons'
import { AYUDA_PASSWORD, codigoValido, estadoCampo, validarCuenta } from '../utils/validacion'
import { limpiar } from '../utils/texto'
import { solicitarCodigoRegistro } from '../services/api'

const vacio = {
  nombreNegocio: '',
  nombreCafeteria: '',
  ubicacion: '',
  escuela: escuelaVacia,
  nombre: '',
  correo: '',
  password: '',
  confirmar: '',
  aceptaTerminos: false,
}

const validar = (form) => {
  const errores = { ...validarCuenta(form) }
  if (!form.nombre.trim()) errores.nombre = 'Escribe tu nombre.'
  if (form.confirmar !== form.password) errores.confirmar = 'Las contraseñas no coinciden.'
  if (!form.nombreNegocio.trim()) errores.nombreNegocio = 'Escribe el nombre de tu negocio.'
  const escuela = validarEscuela(form.escuela)
  if (escuela.escuela) errores.escuela = escuela.escuela
  if (escuela.ciudad) errores.ciudad = escuela.ciudad
  if (!form.aceptaTerminos) errores.aceptaTerminos = 'Para registrarte, acepta los términos y el aviso de privacidad.'
  return errores
}

const ERRORES_CODIGO = ['CODIGO_INVALIDO', 'CODIGO_REQUERIDO']

// Registro público para dueños, en dos pasos:
// 1. datos de la cafetería y de la cuenta; 2. el código que llega al correo.
// Al terminar, el negocio queda en revisión hasta que la plataforma lo aprueba.
// Los vendedores no se registran aquí: el dueño les crea la cuenta desde el panel.
export const RegistroDueno = ({ onRegistrar, onVolver }) => {
  const [paso, setPaso] = useState('datos') // 'datos' | 'codigo'
  const [form, setForm] = useState(vacio)
  const [errores, setErrores] = useState({})
  const [correoDuplicado, setCorreoDuplicado] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [codigoError, setCodigoError] = useState(null)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [intentos, setIntentos] = useState(0)
  const formRef = useRef(null)

  // Tras un envío con errores, el cursor va al primer campo que hay que corregir
  useEffect(() => {
    if (intentos === 0) return
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [intentos])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [paso])

  const quitarError = (...campos) =>
    setErrores((e) => (campos.some((c) => e[c]) ? { ...e, ...Object.fromEntries(campos.map((c) => [c, undefined])) } : e))

  const set = (campo) => (event) => {
    const { type, checked, value } = event.target
    setForm((f) => ({ ...f, [campo]: type === 'checkbox' ? checked : value }))
    quitarError(campo)
    if (campo === 'correo') setCorreoDuplicado(false)
  }

  const cambiarEscuela = (cambio) => {
    setForm((f) => ({ ...f, escuela: cambio(f.escuela) }))
    quitarError('escuela', 'ciudad')
  }

  const attrs = (campo) => estadoCampo(errores, campo)

  const marcarCorreoDuplicado = () => {
    setPaso('datos')
    setCorreoDuplicado(true)
    setErrores((e) => ({ ...e, correo: 'duplicado' }))
    setIntentos((n) => n + 1)
  }

  // Crea la cuenta, el negocio y la cafetería. Sin código solo si el servidor no manda correos.
  // avisoEnvio: por qué no se pudo mandar el código, si se intentó registrar sin él
  const registrar = async (codigoVerificacion, avisoEnvio = null) => {
    const nombreNegocio = limpiar(form.nombreNegocio)
    try {
      await onRegistrar({
        dueno: {
          nombre: limpiar(form.nombre),
          correo: form.correo.trim(),
          password: form.password,
          ...(codigoVerificacion ? { codigoVerificacion } : {}),
        },
        nombreNegocio,
        // Si no escribe otro nombre, la cafetería se llama como el negocio
        nombreCafeteria: limpiar(form.nombreCafeteria) || nombreNegocio,
        ubicacion: limpiar(form.ubicacion),
        ...datosEscuela(form.escuela),
        // El servidor no crea la cuenta sin esto
        aceptaTerminos: form.aceptaTerminos,
      })
    } catch (err) {
      if (err.code === 'CORREO_DUPLICADO') marcarCorreoDuplicado()
      // El servidor sí pide el código pero el correo no salió: el problema es el envío
      else if (ERRORES_CODIGO.includes(err.code) && avisoEnvio) setError(avisoEnvio)
      else if (ERRORES_CODIGO.includes(err.code)) setCodigoError(err.message)
      else setError(err.message)
      setEnviando(false)
    }
  }

  // Manda el código al correo. Devuelve { estado: 'enviado' | 'sin-correo' | 'error', mensaje }.
  const pedirCodigo = async () => {
    try {
      await solicitarCodigoRegistro(form.correo.trim(), limpiar(form.nombre))
      return { estado: 'enviado' }
    } catch (err) {
      // El correo no salió: se intenta registrar sin código por si el servidor no tiene correos
      if (err.code === 'SERVICE_UNAVAILABLE') return { estado: 'sin-correo', mensaje: err.message }
      if (err.code === 'CORREO_DUPLICADO') marcarCorreoDuplicado()
      else setError(err.message)
      return { estado: 'error' }
    }
  }

  const enviarDatos = async () => {
    const encontrados = validar(form)
    setErrores(encontrados)
    setCorreoDuplicado(false)
    if (Object.values(encontrados).some(Boolean)) {
      setIntentos((n) => n + 1)
      return
    }
    setEnviando(true)
    const resultado = await pedirCodigo()
    if (resultado.estado === 'enviado') {
      setCodigo('')
      setCodigoError(null)
      setPaso('codigo')
      setEnviando(false)
    } else if (resultado.estado === 'sin-correo') {
      await registrar(null, resultado.mensaje)
    } else {
      setEnviando(false)
    }
  }

  const enviarCodigo = async () => {
    if (!codigoValido(codigo)) {
      setCodigoError('Escribe los 6 dígitos del código.')
      return
    }
    setEnviando(true)
    await registrar(codigo.trim())
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (enviando) return
    setError(null)
    if (paso === 'datos') enviarDatos()
    else enviarCodigo()
  }

  const reenviar = async () => {
    setError(null)
    setCodigoError(null)
    const resultado = await pedirCodigo()
    if (resultado.estado === 'sin-correo') setError(resultado.mensaje)
    return resultado.estado === 'enviado'
  }

  return (
    <form ref={formRef} className="login-card registro-card" onSubmit={handleSubmit} noValidate>
      <div className="brand login-brand-mobile">
        <span className="brand-mark">
          <IconCoffee size={22} />
        </span>
        <span className="brand-name">Cafe Online</span>
      </div>

      <ol className="registro-progreso" aria-label="Pasos del registro">
        <li className={paso === 'datos' ? 'is-actual' : 'is-hecho'} aria-current={paso === 'datos' ? 'step' : undefined}>
          Tus datos
        </li>
        <li className={paso === 'codigo' ? 'is-actual' : ''} aria-current={paso === 'codigo' ? 'step' : undefined}>
          Confirma tu correo
        </li>
      </ol>

      <h2 className="login-title">{paso === 'datos' ? 'Registra tu cafetería' : 'Confirma tu correo'}</h2>
      <p className="login-sub">
        {paso === 'datos'
          ? 'Recibe pedidos de los alumnos desde la app. Revisamos cada solicitud antes de publicar la cafetería.'
          : 'Es el último paso para enviar tu solicitud.'}
      </p>

      {error && (
        <div className="alerta alerta-error" role="alert">
          {error}
        </div>
      )}

      {paso === 'codigo' ? (
        <>
          <CodigoCorreo
            mensaje={
              <>
                Te mandamos un código a <strong>{form.correo.trim()}</strong> para confirmar que es tuyo.
              </>
            }
            codigo={codigo}
            onCodigo={(valor) => {
              setCodigo(valor)
              setCodigoError(null)
            }}
            error={codigoError}
            cargando={enviando}
            onReenviar={reenviar}
            onEditar={() => {
              setPaso('datos')
              setError(null)
            }}
          />

          <dl className="registro-resumen">
            <div>
              <dt>Negocio</dt>
              <dd>{limpiar(form.nombreNegocio)}</dd>
            </div>
            <div>
              <dt>Escuela</dt>
              <dd>{form.escuela.escuela?.nombre ?? limpiar(form.escuela.texto)}</dd>
            </div>
            <div>
              <dt>Dueño</dt>
              <dd>{limpiar(form.nombre)}</dd>
            </div>
          </dl>

          <button type="submit" className="boton boton-primario boton-bloque" disabled={enviando}>
            {enviando ? (
              'Enviando solicitud…'
            ) : (
              <>
                <IconSend size={17} /> Enviar solicitud
              </>
            )}
          </button>
        </>
      ) : (
        <>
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
                {!errores.correo && (
                  <span className="campo-sub">Te mandaremos un código para confirmar que es tuyo.</span>
                )}
              </label>
              <label className="campo">
                <span className="campo-label requerido">Contraseña</span>
                <CampoPassword
                  value={form.password}
                  onChange={set('password')}
                  autoComplete="new-password"
                  placeholder={AYUDA_PASSWORD}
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

          {/* Los enlaces abren otra pestaña para no perder lo que ya se escribió */}
          <div className="campo">
            <label className="check">
              <input
                type="checkbox"
                checked={form.aceptaTerminos}
                onChange={set('aceptaTerminos')}
                {...attrs('aceptaTerminos')}
              />
              <span className="check-texto">
                <span>
                  He leído y acepto los{' '}
                  <a href="/terminos" className="enlace" target="_blank" rel="noopener noreferrer">
                    términos y condiciones
                  </a>{' '}
                  y el{' '}
                  <a href="/privacidad" className="enlace" target="_blank" rel="noopener noreferrer">
                    aviso de privacidad
                  </a>
                  .
                </span>
              </span>
            </label>
            <ErrorCampo id="error-aceptaTerminos" mensaje={errores.aceptaTerminos} />
          </div>

          <button type="submit" className="boton boton-primario boton-bloque" disabled={enviando}>
            {enviando ? (
              'Enviando código…'
            ) : (
              <>
                Continuar <IconArrowRight size={17} />
              </>
            )}
          </button>
        </>
      )}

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
