import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import Modal from '../Modal'
import ErrorCampo from '../ErrorCampo'
import CampoEscuela from '../CampoEscuela'
import { datosEscuela, escuelaVacia, validarEscuela } from '../../utils/escuela'
import { IconMapPin, IconPlus, IconStore } from '../Icons'
import { registrarCafeteria } from '../../services/api'
import { estadoCampo } from '../../utils/validacion'
import { limpiar } from '../../utils/texto'

const ESTADO_NEGOCIO = {
  APROBADO: { texto: 'Aprobado', clase: 'estado-entregado' },
  EN_REVISION: { texto: 'En revisión', clase: 'estado-pendiente' },
  RECHAZADO: { texto: 'Rechazado', clase: 'estado-cancelado' },
}

// Alta de una cafetería del negocio. La escuela se busca en el catálogo o se escribe a mano.
const FormCafeteria = ({ onClose, onRegistrada }) => {
  const [form, setForm] = useState({ nombre: '', ubicacion: '', escuela: escuelaVacia })
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  const set = (campo) => (e) => {
    const { value } = e.target
    setForm((f) => ({ ...f, [campo]: value }))
    setErrores((er) => (er[campo] ? { ...er, [campo]: undefined } : er))
  }

  const cambiarEscuela = (cambio) => {
    setForm((f) => ({ ...f, escuela: cambio(f.escuela) }))
    setErrores((er) => (er.escuela || er.ciudad ? { ...er, escuela: undefined, ciudad: undefined } : er))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const encontrados = { ...validarEscuela(form.escuela) }
    if (!limpiar(form.nombre)) encontrados.nombre = 'Escribe el nombre de la cafetería.'
    setErrores(encontrados)
    setError(null)
    if (Object.values(encontrados).some(Boolean)) return

    setGuardando(true)
    try {
      const nueva = await registrarCafeteria({
        nombre: limpiar(form.nombre),
        ubicacion: limpiar(form.ubicacion),
        ...datosEscuela(form.escuela),
      })
      onRegistrada(nueva)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal
      titulo="Registrar cafetería"
      onClose={onClose}
      pie={
        <>
          <button type="button" className="boton boton-secundario" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="form-cafeteria" className="boton boton-primario" disabled={guardando}>
            {guardando ? 'Registrando…' : 'Registrar'}
          </button>
        </>
      }
    >
      <form id="form-cafeteria" className="form-grid" onSubmit={handleSubmit} noValidate>
        <p className="nota-requeridos campo-ancho">
          Puede estar en cualquier escuela. Los campos con <span className="requerido" aria-hidden="true" /> son
          obligatorios.
        </p>

        <label className="campo campo-ancho">
          <span className="campo-label requerido">Nombre de la cafetería</span>
          <input
            className="input"
            value={form.nombre}
            onChange={set('nombre')}
            autoFocus
            placeholder="Ej. Latosos Biblioteca"
            {...estadoCampo(errores, 'nombre')}
          />
          <ErrorCampo id="error-nombre" mensaje={errores.nombre} />
        </label>

        <CampoEscuela
          valor={form.escuela}
          onChange={cambiarEscuela}
          errores={{ escuela: errores.escuela, ciudad: errores.ciudad }}
        />

        <label className="campo campo-ancho">
          <span className="campo-label">Ubicación en el campus</span>
          <input className="input" value={form.ubicacion} onChange={set('ubicacion')} placeholder="Ej. Edificio B, planta baja" />
        </label>

        {error && (
          <div className="alerta alerta-error campo-ancho" role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}

FormCafeteria.propTypes = {
  onClose: PropTypes.func.isRequired,
  onRegistrada: PropTypes.func.isRequired,
}

export const Cafeterias = ({
  negocio,
  cafeteriaId,
  onSelectCafeteria,
  onRegistrada,
  abrirRegistro = false,
  onRegistroAbierto = () => {},
}) => {
  // Se abre directo el formulario cuando se llega desde "Registrar cafetería" del resumen
  const [abierto, setAbierto] = useState(abrirRegistro)

  useEffect(() => {
    if (abrirRegistro) onRegistroAbierto()
  }, [abrirRegistro, onRegistroAbierto])
  const [aviso, setAviso] = useState(null)
  const cafeterias = negocio?.cafeterias ?? []
  const estado = ESTADO_NEGOCIO[negocio?.estado] ?? null

  const alRegistrar = async (nueva) => {
    setAbierto(false)
    await onRegistrada(nueva)
    setAviso(
      nueva.activa
        ? `“${nueva.nombre}” ya está registrada y visible en la app.`
        : `“${nueva.nombre}” quedó registrada. Los clientes la verán cuando se apruebe tu negocio.`,
    )
  }

  return (
    <section className="vista" aria-labelledby="titulo-cafeterias">
      <div className="vista-header">
        <div>
          <h1 id="titulo-cafeterias" className="vista-titulo">
            Cafeterías
          </h1>
          <p className="vista-sub">
            {negocio?.nombre}
            {estado && <span className={`estado-badge ${estado.clase}`}>{estado.texto}</span>}
          </p>
        </div>
        <div className="vista-acciones">
          <button type="button" className="boton boton-primario" onClick={() => setAbierto(true)}>
            <IconPlus size={17} /> Registrar cafetería
          </button>
        </div>
      </div>

      {aviso && (
        <div className="alerta alerta-ok" role="status">
          {aviso}
        </div>
      )}

      {cafeterias.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">Aún no tienes cafeterías</p>
          <p className="empty-text">Registra la primera para empezar a recibir pedidos.</p>
        </div>
      ) : (
        <ul className="grid-cafeterias">
          {cafeterias.map((cafe) => {
            const actual = cafe.id === cafeteriaId
            return (
              <li key={cafe.id} className={`cafeteria-card${actual ? ' is-actual' : ''}`}>
                <div className="cafeteria-card-icono">
                  <IconStore size={22} />
                </div>
                <div className="cafeteria-card-info">
                  <strong>{cafe.nombre}</strong>
                  <span className="texto-muted">
                    {cafe.escuela?.nombre}
                    {cafe.escuela?.ciudad && ` · ${cafe.escuela.ciudad}`}
                  </span>
                  {cafe.ubicacion && (
                    <span className="con-icono texto-muted">
                      <IconMapPin size={14} /> {cafe.ubicacion}
                    </span>
                  )}
                  <span className={`estado-badge ${cafe.activa ? 'estado-entregado' : 'estado-cancelado'}`}>
                    {cafe.activa ? 'Visible en la app' : 'Oculta'}
                  </span>
                </div>
                <div className="cafeteria-card-acciones">
                  {actual ? (
                    <span className="chip">Seleccionada</span>
                  ) : (
                    <button type="button" className="boton boton-secundario" onClick={() => onSelectCafeteria(cafe.id, 'pedidos')}>
                      Ver pedidos
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {abierto && <FormCafeteria onClose={() => setAbierto(false)} onRegistrada={alRegistrar} />}
    </section>
  )
}

Cafeterias.propTypes = {
  negocio: PropTypes.shape({
    nombre: PropTypes.string,
    estado: PropTypes.string,
    motivoRechazo: PropTypes.string,
    cafeterias: PropTypes.arrayOf(PropTypes.object),
  }),
  cafeteriaId: PropTypes.string,
  onSelectCafeteria: PropTypes.func.isRequired,
  onRegistrada: PropTypes.func.isRequired,
  abrirRegistro: PropTypes.bool,
  onRegistroAbierto: PropTypes.func,
}

export default Cafeterias
