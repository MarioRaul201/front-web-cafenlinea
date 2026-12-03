import PropTypes from 'prop-types'

// Mensaje de error que va debajo de un campo del formulario
export const ErrorCampo = ({ id, mensaje = null }) =>
  mensaje ? (
    <span id={id} className="campo-error" role="alert">
      {mensaje}
    </span>
  ) : null

ErrorCampo.propTypes = {
  id: PropTypes.string.isRequired,
  mensaje: PropTypes.string,
}

export default ErrorCampo
