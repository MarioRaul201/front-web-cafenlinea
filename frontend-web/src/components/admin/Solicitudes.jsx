import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import Modal from '../Modal'
import ErrorCampo from '../ErrorCampo'
import { IconCheck, IconMail, IconMapPin, IconRefresh, IconSearch, IconStore, IconUser, IconX } from '../Icons'
import { aprobarNegocio, getNegociosPorEstado, rechazarNegocio } from '../../services/api'
import { formatFecha, haceCuanto } from '../../utils/formato'
import { normalizar } from '../../utils/texto'

// Mismo máximo que valida el backend
const MOTIVO_MAX = 300

const PESTANAS = [
  { estado: 'EN_REVISION', label: 'En revisión' },
  { estado: 'APROBADO', label: 'Aprobados' },
  { estado: 'RECHAZADO', label: 'Rechazados' },
]

const ESTADO_BADGE = {
  EN_REVISION: { texto: 'En revisión', clase: 'estado-pendiente' },
  APROBADO: { texto: 'Aprobado', clase: 'estado-listo' },
  RECHAZADO: { texto: 'Rechazado', clase: 'estado-cancelado' },
}

const VACIOS = {
  EN_REVISION: ['No hay solicitudes por revisar', 'Cuando un dueño registre su cafetería, aparecerá aquí.'],
  APROBADO: ['Aún no hay negocios aprobados', 'Los negocios que apruebes aparecerán aquí.'],
  RECHAZADO: ['No hay negocios rechazados', 'Aquí aparecen las solicitudes rechazadas y los negocios dados de baja.'],
}

// "hace 2 h" o "el 3 dic"
const cuandoFue = (iso) => {
  const texto = haceCuanto(iso)
  return texto.startsWith('hace') || texto === 'justo ahora' ? texto : `el ${texto}`
}

// Confirmación antes de aprobar
const ConfirmarAprobar = ({ negocio, onClose, onHecho }) => {
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  const aprobar = async () => {
    setGuardando(true)
    setError(null)
    try {
      onHecho(await aprobarNegocio(negocio.id), `“${negocio.nombre}” fue aprobado. Sus cafeterías ya se ven en la app.`)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal
      titulo={`¿Aprobar ${negocio.nombre}?`}
      onClose={onClose}
      ancho="sm"
      pie={
        <>
          <button type="button" className="boton boton-secundario" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="boton boton-primario" onClick={aprobar} disabled={guardando}>
            {guardando ? 'Aprobando…' : 'Aprobar negocio'}
          </button>
        </>
      }
    >
      <p>
        Sus {negocio.cafeterias.length === 1 ? 'cafetería se mostrará' : `${negocio.cafeterias.length} cafeterías se mostrarán`}{' '}
        a los alumnos en la app y podrán empezar a recibir pedidos.
      </p>
      {error && (
        <div className="alerta alerta-error" role="alert">
          {error}
        </div>
      )}
    </Modal>
  )
}

ConfirmarAprobar.propTypes = {
  negocio: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onHecho: PropTypes.func.isRequired,
}

// Rechazar una solicitud o dar de baja un negocio aprobado: el motivo es obligatorio
const FormRechazo = ({ negocio, onClose, onHecho }) => {
  const esBaja = negocio.estado === 'APROBADO'
  const [motivo, setMotivo] = useState('')
  const [errorMotivo, setErrorMotivo] = useState(null)
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const limpio = motivo.trim()
    if (!limpio) {
      setErrorMotivo('Escribe el motivo para el dueño.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      const actualizado = await rechazarNegocio(negocio.id, limpio)
      onHecho(actualizado, esBaja ? `“${negocio.nombre}” fue dado de baja.` : `Se rechazó la solicitud de “${negocio.nombre}”.`)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal
      titulo={esBaja ? `¿Dar de baja ${negocio.nombre}?` : `¿Rechazar ${negocio.nombre}?`}
      onClose={onClose}
      pie={
        <>
          <button type="button" className="boton boton-secundario" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="form-rechazo" className="boton boton-peligro" disabled={guardando}>
            {guardando ? 'Guardando…' : esBaja ? 'Dar de baja' : 'Rechazar solicitud'}
          </button>
        </>
      }
    >
      <form id="form-rechazo" onSubmit={handleSubmit} noValidate>
        <p>
          Sus cafeterías dejarán de verse en la app y el dueño verá el motivo en su panel.
          {esBaja ? ' Puedes volver a aprobarlo después.' : ''}
        </p>
        <label className="campo">
          <span className="campo-label requerido">Motivo</span>
          <textarea
            className="input"
            rows={4}
            value={motivo}
            maxLength={MOTIVO_MAX}
            onChange={(e) => {
              setMotivo(e.target.value)
              setErrorMotivo(null)
            }}
            placeholder={esBaja ? 'Ej. Terminó el convenio con la escuela.' : 'Ej. No pudimos confirmar que la cafetería está en esa escuela.'}
            autoFocus
            aria-invalid={errorMotivo ? 'true' : undefined}
            aria-describedby="error-motivo ayuda-motivo"
          />
          <ErrorCampo id="error-motivo" mensaje={errorMotivo} />
          <span id="ayuda-motivo" className="campo-sub contador">
            {motivo.length}/{MOTIVO_MAX}
          </span>
        </label>
        {error && (
          <div className="alerta alerta-error" role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}

FormRechazo.propTypes = {
  negocio: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onHecho: PropTypes.func.isRequired,
}

const TarjetaNegocio = ({ negocio, onAprobar, onRechazar }) => {
  const badge = ESTADO_BADGE[negocio.estado]
  return (
    <li className="tarjeta negocio-card">
      <div className="negocio-card-header">
        <div className="negocio-card-titulo">
          <h2>{negocio.nombre}</h2>
          {badge && <span className={`estado-badge ${badge.clase}`}>{badge.texto}</span>}
        </div>
        {negocio.creadoEn && (
          <span className="texto-muted negocio-card-fecha" title={formatFecha(negocio.creadoEn)}>
            Se registró {cuandoFue(negocio.creadoEn)}
          </span>
        )}
      </div>

      <div className="negocio-card-cuerpo">
        <div className="negocio-dato">
          <span className="negocio-dato-icono">
            <IconUser size={18} />
          </span>
          <div>
            <strong>{negocio.dueno?.nombre ?? 'Dueño sin cuenta'}</strong>
            {negocio.dueno?.correo && (
              <a href={`mailto:${negocio.dueno.correo}`} className="con-icono texto-muted enlace-suave">
                <IconMail size={14} /> {negocio.dueno.correo}
              </a>
            )}
          </div>
        </div>

        <ul className="negocio-cafeterias">
          {negocio.cafeterias.map((c) => (
            <li key={c.id}>
              <span className="negocio-dato-icono">
                <IconStore size={18} />
              </span>
              <div>
                <strong>{c.nombre}</strong>
                <span className="texto-muted">
                  {c.escuela?.nombre}
                  {c.escuela?.ciudad && ` · ${c.escuela.ciudad}`}
                </span>
                {c.ubicacion && (
                  <span className="con-icono texto-muted">
                    <IconMapPin size={13} /> {c.ubicacion}
                  </span>
                )}
              </div>
            </li>
          ))}
          {negocio.cafeterias.length === 0 && <li className="texto-muted">Sin cafeterías registradas.</li>}
        </ul>

        {negocio.estado === 'RECHAZADO' && negocio.motivoRechazo && (
          <p className="negocio-motivo">
            <strong>Motivo:</strong> {negocio.motivoRechazo}
          </p>
        )}
      </div>

      <div className="negocio-card-acciones">
        {negocio.estado !== 'APROBADO' && (
          <button type="button" className="boton boton-primario" onClick={() => onAprobar(negocio)}>
            <IconCheck size={17} /> {negocio.estado === 'RECHAZADO' ? 'Aprobar de nuevo' : 'Aprobar'}
          </button>
        )}
        {negocio.estado === 'EN_REVISION' && (
          <button type="button" className="boton boton-peligro-suave" onClick={() => onRechazar(negocio)}>
            <IconX size={17} /> Rechazar
          </button>
        )}
        {negocio.estado === 'APROBADO' && (
          <button type="button" className="boton boton-peligro-suave" onClick={() => onRechazar(negocio)}>
            Dar de baja
          </button>
        )}
      </div>
    </li>
  )
}

TarjetaNegocio.propTypes = {
  negocio: PropTypes.object.isRequired,
  onAprobar: PropTypes.func.isRequired,
  onRechazar: PropTypes.func.isRequired,
}

// ADMIN_PLATAFORMA: revisa las solicitudes de los dueños y administra los negocios
export const Solicitudes = ({ onPendientes = () => {} }) => {
  const [listas, setListas] = useState({ EN_REVISION: null, APROBADO: null, RECHAZADO: null })
  const [pestana, setPestana] = useState('EN_REVISION')
  const [busqueda, setBusqueda] = useState('')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [aprobando, setAprobando] = useState(null)
  const [rechazando, setRechazando] = useState(null)
  const [aviso, setAviso] = useState(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const [revision, aprobados, rechazados] = await Promise.all(PESTANAS.map((p) => getNegociosPorEstado(p.estado)))
      setListas({ EN_REVISION: revision, APROBADO: aprobados, RECHAZADO: rechazados })
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  useEffect(() => {
    if (listas.EN_REVISION) onPendientes(listas.EN_REVISION.length)
  }, [listas.EN_REVISION, onPendientes])

  useEffect(() => {
    if (!aviso) return undefined
    const t = setTimeout(() => setAviso(null), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  // Mueve el negocio a la lista de su nuevo estado
  const alCambiar = (actualizado, mensaje) => {
    setListas((actual) => {
      const sin = Object.fromEntries(
        Object.entries(actual).map(([estado, lista]) => [estado, (lista ?? []).filter((n) => n.id !== actualizado.id)]),
      )
      sin[actualizado.estado] = [actualizado, ...(sin[actualizado.estado] ?? [])]
      return sin
    })
    setAprobando(null)
    setRechazando(null)
    setAviso(mensaje)
  }

  const visibles = useMemo(() => {
    const texto = normalizar(busqueda)
    const lista = listas[pestana] ?? []
    if (!texto) return lista
    return lista.filter((n) =>
      [n.nombre, n.dueno?.nombre, n.dueno?.correo, ...n.cafeterias.flatMap((c) => [c.nombre, c.escuela?.nombre])]
        .filter(Boolean)
        .some((v) => normalizar(v).includes(texto)),
    )
  }, [listas, pestana, busqueda])

  const cargado = listas[pestana] !== null
  const [vacioTitulo, vacioTexto] = VACIOS[pestana]

  return (
    <section className="vista" aria-labelledby="titulo-solicitudes">
      <div className="vista-header">
        <div>
          <h1 id="titulo-solicitudes" className="vista-titulo">
            Negocios
          </h1>
          <p className="vista-sub">Revisa las solicitudes de las cafeterías y administra los negocios de la plataforma.</p>
        </div>
        <div className="vista-acciones">
          <button type="button" className="icon-btn" onClick={cargar} aria-label="Actualizar" title="Actualizar" disabled={cargando}>
            <IconRefresh size={18} className={cargando ? 'girando' : ''} />
          </button>
        </div>
      </div>

      {aviso && (
        <div className="alerta alerta-ok" role="status">
          {aviso}
        </div>
      )}

      <div className="filtros">
        <div className="segmentado" role="group" aria-label="Estado">
          {PESTANAS.map((p) => (
            <button
              key={p.estado}
              type="button"
              className={pestana === p.estado ? 'active' : ''}
              aria-pressed={pestana === p.estado}
              onClick={() => setPestana(p.estado)}
            >
              {p.label}
              {listas[p.estado] && <span className="segmentado-count">{listas[p.estado].length}</span>}
            </button>
          ))}
        </div>
        <div className="buscador">
          <IconSearch size={17} className="buscador-icono" />
          <input
            type="search"
            className="input"
            placeholder="Buscar negocio, dueño o escuela…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar negocios"
          />
        </div>
      </div>

      {error ? (
        <div className="empty-state is-error" role="alert">
          <p className="empty-title">No se pudieron cargar los negocios</p>
          <p className="empty-text">{error}</p>
          <button type="button" className="boton boton-secundario" onClick={cargar}>
            Reintentar
          </button>
        </div>
      ) : !cargado ? (
        <div className="lista-negocios">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="tarjeta negocio-card">
              <span className="skeleton skeleton-line w-50" />
              <span className="skeleton skeleton-line w-75" />
              <span className="skeleton skeleton-line w-100" />
            </div>
          ))}
        </div>
      ) : visibles.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">{busqueda ? 'Sin resultados' : vacioTitulo}</p>
          <p className="empty-text">{busqueda ? 'Ningún negocio coincide con la búsqueda.' : vacioTexto}</p>
        </div>
      ) : (
        <ul className="lista-negocios">
          {visibles.map((n) => (
            <TarjetaNegocio key={n.id} negocio={n} onAprobar={setAprobando} onRechazar={setRechazando} />
          ))}
        </ul>
      )}

      {aprobando && <ConfirmarAprobar negocio={aprobando} onClose={() => setAprobando(null)} onHecho={alCambiar} />}
      {rechazando && <FormRechazo negocio={rechazando} onClose={() => setRechazando(null)} onHecho={alCambiar} />}
    </section>
  )
}

Solicitudes.propTypes = {
  onPendientes: PropTypes.func,
}

export default Solicitudes
