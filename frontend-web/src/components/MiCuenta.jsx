import { useState } from 'react'
import PropTypes from 'prop-types'
import Modal from './Modal'
import ErrorCampo from './ErrorCampo'
import CampoPassword from './CampoPassword'
import { IconCamera, IconChat, IconLock, IconMail, IconUser } from './Icons'
import { actualizarFotoPerfil, actualizarMiNombre, cambiarPassword, subirFotoPerfil } from '../services/api'
import { PASSWORD_MIN, validarPasswordNueva } from '../utils/validacion'
import { limpiar } from '../utils/texto'
import { CONTACTO, ETIQUETA_ROL } from '../utils/empresa'

// Mismo máximo que valida el backend
const NOMBRE_MAX = 80

// Foto, nombre y contraseña de la cuenta de la sesión
export const MiCuenta = ({ usuario, onClose, onActualizado }) => {
  const [nombre, setNombre] = useState(usuario.nombre)
  const [estadoNombre, setEstadoNombre] = useState({ guardando: false, error: null, ok: false })
  const [subiendo, setSubiendo] = useState(false)
  const [errorFoto, setErrorFoto] = useState(null)
  const [pass, setPass] = useState({ actual: '', nueva: '', confirmar: '' })
  const [erroresPass, setErroresPass] = useState({})
  const [estadoPass, setEstadoPass] = useState({ guardando: false, error: null, ok: false })

  const alElegirFoto = async (event) => {
    const archivo = event.target.files?.[0]
    event.target.value = ''
    if (!archivo) return
    if (!archivo.type.startsWith('image/')) {
      setErrorFoto('El archivo debe ser una imagen.')
      return
    }
    setSubiendo(true)
    setErrorFoto(null)
    try {
      const url = await subirFotoPerfil(archivo)
      onActualizado(await actualizarFotoPerfil(url))
    } catch (err) {
      setErrorFoto(err.message)
    } finally {
      setSubiendo(false)
    }
  }

  const guardarNombre = async (event) => {
    event.preventDefault()
    const limpio = limpiar(nombre)
    if (!limpio) {
      setEstadoNombre({ guardando: false, error: 'Escribe tu nombre.', ok: false })
      return
    }
    if (limpio === usuario.nombre) return
    setEstadoNombre({ guardando: true, error: null, ok: false })
    try {
      const actualizado = await actualizarMiNombre(limpio)
      onActualizado(actualizado)
      setNombre(actualizado.nombre)
      setEstadoNombre({ guardando: false, error: null, ok: true })
    } catch (err) {
      setEstadoNombre({ guardando: false, error: err.message, ok: false })
    }
  }

  const setP = (campo) => (e) => {
    const { value } = e.target
    setPass((p) => ({ ...p, [campo]: value }))
    setErroresPass((er) => (er[campo] ? { ...er, [campo]: undefined } : er))
    setEstadoPass((s) => ({ ...s, ok: false }))
  }

  const guardarPassword = async (event) => {
    event.preventDefault()
    const errores = validarPasswordNueva(pass.nueva, pass.confirmar)
    if (!pass.actual) errores.actual = 'Escribe tu contraseña actual.'
    if (pass.actual && pass.nueva && pass.actual === pass.nueva) errores.nueva = 'La contraseña nueva debe ser distinta a la actual.'
    setErroresPass(errores)
    if (Object.keys(errores).length > 0) return
    setEstadoPass({ guardando: true, error: null, ok: false })
    try {
      await cambiarPassword(pass.actual, pass.nueva)
      setPass({ actual: '', nueva: '', confirmar: '' })
      setEstadoPass({ guardando: false, error: null, ok: true })
    } catch (err) {
      setEstadoPass({ guardando: false, error: err.message, ok: false })
    }
  }

  const lugar = [usuario.escuela?.nombre].filter(Boolean).join(' · ')

  return (
    <Modal titulo="Mi cuenta" onClose={onClose} variante="drawer">
      <div className="micuenta">
        <div className="micuenta-perfil">
          <div className="micuenta-avatar">
            {usuario.fotoPerfilUrl ? <img src={usuario.fotoPerfilUrl} alt="" /> : <span>{usuario.nombre.charAt(0).toUpperCase()}</span>}
            <label className={`micuenta-avatar-boton${subiendo ? ' is-disabled' : ''}`} title="Cambiar foto">
              <IconCamera size={16} />
              <span className="solo-lectores">Cambiar foto</span>
              <input type="file" accept="image/*" onChange={alElegirFoto} disabled={subiendo} hidden />
            </label>
          </div>
          <div className="micuenta-perfil-texto">
            <strong>{usuario.nombre}</strong>
            <span className="texto-muted">{usuario.correo}</span>
            <span className="chip">{ETIQUETA_ROL[usuario.rol] ?? usuario.rol}</span>
            {lugar && <span className="texto-muted">{lugar}</span>}
          </div>
        </div>
        {subiendo && <p className="campo-sub" role="status">Subiendo foto…</p>}
        {errorFoto && (
          <div className="alerta alerta-error" role="alert">
            {errorFoto}
          </div>
        )}

        <form className="micuenta-seccion" onSubmit={guardarNombre} noValidate>
          <h3 className="micuenta-titulo con-icono">
            <IconUser size={17} /> Nombre
          </h3>
          <div className="micuenta-fila">
            <input
              className="input"
              value={nombre}
              maxLength={NOMBRE_MAX}
              onChange={(e) => {
                setNombre(e.target.value)
                setEstadoNombre({ guardando: false, error: null, ok: false })
              }}
              aria-label="Nombre"
              aria-invalid={estadoNombre.error ? 'true' : undefined}
              autoComplete="name"
            />
            <button
              type="submit"
              className="boton boton-secundario"
              disabled={estadoNombre.guardando || limpiar(nombre) === usuario.nombre}
            >
              {estadoNombre.guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
          <ErrorCampo id="error-nombre-cuenta" mensaje={estadoNombre.error} />
          {estadoNombre.ok && (
            <span className="campo-ok" role="status">
              Nombre actualizado.
            </span>
          )}
        </form>

        <form className="micuenta-seccion" onSubmit={guardarPassword} noValidate>
          <h3 className="micuenta-titulo con-icono">
            <IconLock size={17} /> Cambiar contraseña
          </h3>
          <label className="campo">
            <span className="campo-label requerido">Contraseña actual</span>
            <CampoPassword
              value={pass.actual}
              onChange={setP('actual')}
              autoComplete="current-password"
              aria-invalid={erroresPass.actual ? 'true' : undefined}
            />
            <ErrorCampo id="error-pass-actual" mensaje={erroresPass.actual} />
          </label>
          <label className="campo">
            <span className="campo-label requerido">Contraseña nueva</span>
            <CampoPassword
              value={pass.nueva}
              onChange={setP('nueva')}
              autoComplete="new-password"
              placeholder={`Mínimo ${PASSWORD_MIN} caracteres`}
              aria-invalid={erroresPass.nueva ? 'true' : undefined}
            />
            <ErrorCampo id="error-pass-nueva" mensaje={erroresPass.nueva} />
          </label>
          <label className="campo">
            <span className="campo-label requerido">Confirma la contraseña nueva</span>
            <CampoPassword
              value={pass.confirmar}
              onChange={setP('confirmar')}
              autoComplete="new-password"
              aria-invalid={erroresPass.confirmar ? 'true' : undefined}
            />
            <ErrorCampo id="error-pass-confirmar" mensaje={erroresPass.confirmar} />
          </label>
          {estadoPass.error && (
            <div className="alerta alerta-error" role="alert">
              {estadoPass.error}
            </div>
          )}
          {estadoPass.ok && (
            <div className="alerta alerta-ok" role="status">
              Contraseña cambiada. Se cerró la sesión en tus otros dispositivos.
            </div>
          )}
          <button type="submit" className="boton boton-primario" disabled={estadoPass.guardando}>
            {estadoPass.guardando ? 'Guardando…' : 'Cambiar contraseña'}
          </button>
        </form>

        <div className="micuenta-seccion">
          <h3 className="micuenta-titulo">¿Necesitas ayuda?</h3>
          <div className="micuenta-soporte">
            <a className="boton boton-secundario" href={`mailto:${CONTACTO.correo}?subject=${encodeURIComponent('Soporte Cafe Online')}`}>
              <IconMail size={17} /> Escribir por correo
            </a>
            <a className="boton boton-secundario" href={CONTACTO.whatsappUrl} target="_blank" rel="noreferrer">
              <IconChat size={17} /> WhatsApp
            </a>
          </div>
          <p className="campo-sub">
            <a href="#terminos" className="enlace-suave" onClick={onClose}>
              Términos y condiciones
            </a>{' '}
            ·{' '}
            <a href="#privacidad" className="enlace-suave" onClick={onClose}>
              Aviso de privacidad
            </a>
          </p>
        </div>
      </div>
    </Modal>
  )
}

MiCuenta.propTypes = {
  usuario: PropTypes.shape({
    nombre: PropTypes.string.isRequired,
    correo: PropTypes.string,
    rol: PropTypes.string.isRequired,
    fotoPerfilUrl: PropTypes.string,
    escuela: PropTypes.shape({ nombre: PropTypes.string }),
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  onActualizado: PropTypes.func.isRequired,
}

export default MiCuenta
