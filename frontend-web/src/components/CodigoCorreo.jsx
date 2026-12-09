import { useEffect, useId, useState } from 'react'
import PropTypes from 'prop-types'
import ErrorCampo from './ErrorCampo'
import { IconMail } from './Icons'
import { CODIGO_LARGO } from '../utils/validacion'

// Segundos de espera antes de poder pedir otro código
const ESPERA_REENVIO = 30

/**
 * Paso "confirma el correo": a qué correo se mandó el código, el campo de 6 dígitos
 * y los botones para reenviarlo o regresar a corregir los datos. Lo usan el registro
 * del dueño, el alta de vendedores y "olvidé mi contraseña".
 */
export const CodigoCorreo = ({
  mensaje,
  codigo,
  onCodigo,
  error = null,
  cargando = false,
  onReenviar,
  onEditar = null,
  textoEditar = 'Cambiar mis datos',
  autoFocus = true,
}) => {
  const id = useId()
  const [espera, setEspera] = useState(ESPERA_REENVIO)
  const [reenviando, setReenviando] = useState(false)
  const [reenviado, setReenviado] = useState(false)

  useEffect(() => {
    if (espera <= 0) return undefined
    const t = setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  const reenviar = async () => {
    setReenviando(true)
    setReenviado(false)
    try {
      // onReenviar devuelve false si no se pudo (el padre muestra el error)
      if ((await onReenviar()) !== false) {
        setReenviado(true)
        setEspera(ESPERA_REENVIO)
      }
    } finally {
      setReenviando(false)
    }
  }

  return (
    <div className="codigo-correo">
      <div className="codigo-correo-aviso">
        <span className="codigo-correo-icono" aria-hidden="true">
          <IconMail size={20} />
        </span>
        <p>{mensaje}</p>
      </div>

      <label className="campo" htmlFor={id}>
        <span className="campo-label requerido">Código de {CODIGO_LARGO} dígitos</span>
        <input
          id={id}
          className="input input-codigo"
          value={codigo}
          onChange={(e) => onCodigo(e.target.value.replace(/\D/g, '').slice(0, CODIGO_LARGO))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="••••••"
          maxLength={CODIGO_LARGO}
          autoFocus={autoFocus}
          disabled={cargando}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : `${id}-ayuda`}
        />
        <ErrorCampo id={`${id}-error`} mensaje={error} />
        {!error && (
          <span id={`${id}-ayuda`} className="campo-sub">
            ¿No te llegó? Revisa la carpeta de spam. El código vence en 15 minutos.
          </span>
        )}
      </label>

      <div className="codigo-correo-acciones">
        <button
          type="button"
          className="boton boton-texto"
          onClick={reenviar}
          disabled={cargando || reenviando || espera > 0}
        >
          {reenviando ? 'Enviando…' : espera > 0 ? `Reenviar código (${espera} s)` : 'Reenviar código'}
        </button>
        {onEditar && (
          <button type="button" className="boton boton-texto" onClick={onEditar} disabled={cargando}>
            {textoEditar}
          </button>
        )}
      </div>
      {reenviado && (
        <p className="campo-sub" role="status">
          Te mandamos un código nuevo.
        </p>
      )}
    </div>
  )
}

CodigoCorreo.propTypes = {
  mensaje: PropTypes.node.isRequired,
  codigo: PropTypes.string.isRequired,
  onCodigo: PropTypes.func.isRequired,
  error: PropTypes.string,
  cargando: PropTypes.bool,
  onReenviar: PropTypes.func.isRequired,
  onEditar: PropTypes.func,
  textoEditar: PropTypes.string,
  autoFocus: PropTypes.bool,
}

export default CodigoCorreo
