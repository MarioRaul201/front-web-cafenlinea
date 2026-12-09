import PropTypes from 'prop-types'
import { IconAlert, IconClock } from './Icons'

// Aviso arriba de todas las secciones del dueño mientras su negocio no está aprobado
export const AvisoNegocio = ({ negocio = null, vista, onIr }) => {
  if (negocio?.estado === 'EN_REVISION') {
    const atajos = [
      { vista: 'productos', texto: 'Preparar el menú' },
      { vista: 'vendedores', texto: 'Dar de alta vendedores' },
    ].filter((a) => a.vista !== vista)

    return (
      <div className="aviso-negocio is-revision" role="status">
        <span className="aviso-negocio-icono">
          <IconClock size={20} />
        </span>
        <div className="aviso-negocio-texto">
          <strong>Tu solicitud está en revisión</strong>
          <span>
            Los alumnos aún no ven tus cafeterías. Mientras la revisamos ya puedes preparar todo para
            empezar a vender.
          </span>
        </div>
        <div className="aviso-negocio-acciones">
          {atajos.map((a) => (
            <button key={a.vista} type="button" className="boton boton-secundario boton-mini" onClick={() => onIr(a.vista)}>
              {a.texto}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (negocio?.estado === 'RECHAZADO') {
    return (
      <div className="aviso-negocio is-rechazado" role="alert">
        <span className="aviso-negocio-icono">
          <IconAlert size={20} />
        </span>
        <div className="aviso-negocio-texto">
          <strong>Tu solicitud no fue aprobada</strong>
          <span>
            {negocio.motivoRechazo ? `Motivo: ${negocio.motivoRechazo}. ` : ''}
            Tus cafeterías no aparecen en la app. Contacta al equipo de Cafe Online para saber más o
            volver a intentarlo.
          </span>
        </div>
      </div>
    )
  }

  return null
}

AvisoNegocio.propTypes = {
  negocio: PropTypes.shape({
    estado: PropTypes.string,
    motivoRechazo: PropTypes.string,
  }),
  vista: PropTypes.string.isRequired,
  onIr: PropTypes.func.isRequired,
}

export default AvisoNegocio
