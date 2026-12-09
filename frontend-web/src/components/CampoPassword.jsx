import { useState } from 'react'
import PropTypes from 'prop-types'
import { IconEye, IconEyeOff } from './Icons'

// Campo de contraseña con un botón para ver lo que se escribió.
// Recibe los mismos props que un <input> (value, onChange, autoComplete, aria-*…).
export const CampoPassword = ({ className = '', ...props }) => {
  const [visible, setVisible] = useState(false)

  return (
    <div className="input-con-accion">
      <input {...props} type={visible ? 'text' : 'password'} className={`input ${className}`.trim()} />
      <button
        type="button"
        className="input-accion"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      >
        {visible ? <IconEyeOff size={18} /> : <IconEye size={18} />}
      </button>
    </div>
  )
}

CampoPassword.propTypes = {
  className: PropTypes.string,
}

export default CampoPassword
