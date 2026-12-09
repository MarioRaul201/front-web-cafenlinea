import { useCallback, useEffect, useMemo, useState } from 'react'
import Modal from '../Modal'
import { IconRefresh, IconSchool, IconSearch } from '../Icons'
import { cambiarEstadoEscuela, getEscuelasPlataforma } from '../../services/api'
import { normalizar } from '../../utils/texto'

// ADMIN_PLATAFORMA: escuelas del catálogo. Una escuela suspendida no aparece en el
// registro y sus alumnos no pueden pedir.
export const Escuelas = () => {
  const [escuelas, setEscuelas] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [ocupada, setOcupada] = useState(null)
  const [suspendiendo, setSuspendiendo] = useState(null)
  const [aviso, setAviso] = useState(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setEscuelas(await getEscuelasPlataforma())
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
    if (!aviso) return undefined
    const t = setTimeout(() => setAviso(null), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  const cambiar = async (escuela, activa) => {
    setOcupada(escuela.id)
    setSuspendiendo(null)
    try {
      const actualizada = await cambiarEstadoEscuela(escuela.id, activa)
      setEscuelas((lista) => lista.map((e) => (e.id === actualizada.id ? actualizada : e)))
      setAviso({ tipo: 'ok', texto: activa ? `${escuela.nombre} se reactivó.` : `${escuela.nombre} quedó suspendida.` })
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    } finally {
      setOcupada(null)
    }
  }

  const visibles = useMemo(() => {
    const texto = normalizar(busqueda)
    const lista = [...(escuelas ?? [])].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    if (!texto) return lista
    return lista.filter((e) => [e.nombre, e.clave, e.ciudad].some((v) => normalizar(v).includes(texto)))
  }, [escuelas, busqueda])

  const suspendidas = (escuelas ?? []).filter((e) => !e.activa).length

  return (
    <section className="vista" aria-labelledby="titulo-escuelas">
      <div className="vista-header">
        <div>
          <h1 id="titulo-escuelas" className="vista-titulo">
            Escuelas
          </h1>
          <p className="vista-sub">
            Una escuela suspendida no aparece en el registro y sus alumnos no pueden hacer pedidos.
          </p>
        </div>
        <div className="vista-acciones">
          <button type="button" className="icon-btn" onClick={cargar} aria-label="Actualizar" title="Actualizar" disabled={cargando}>
            <IconRefresh size={18} className={cargando ? 'girando' : ''} />
          </button>
        </div>
      </div>

      {aviso && (
        <div className={`alerta ${aviso.tipo === 'ok' ? 'alerta-ok' : 'alerta-error'}`} role="status">
          {aviso.texto}
        </div>
      )}

      <div className="filtros">
        <div className="buscador">
          <IconSearch size={17} className="buscador-icono" />
          <input
            type="search"
            className="input"
            placeholder="Buscar por nombre, clave o ciudad…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar escuelas"
          />
        </div>
        {escuelas && (
          <span className="texto-muted filtros-resumen">
            {escuelas.length} escuelas{suspendidas > 0 ? ` · ${suspendidas} suspendidas` : ''}
          </span>
        )}
      </div>

      {error ? (
        <div className="empty-state is-error" role="alert">
          <p className="empty-title">No se pudieron cargar las escuelas</p>
          <p className="empty-text">{error}</p>
          <button type="button" className="boton boton-secundario" onClick={cargar}>
            Reintentar
          </button>
        </div>
      ) : escuelas === null ? (
        <div className="tarjeta">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="skeleton skeleton-line w-100 skeleton-fila" />
          ))}
        </div>
      ) : visibles.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">{busqueda ? 'Sin resultados' : 'Aún no hay escuelas'}</p>
          <p className="empty-text">
            {busqueda ? 'Ninguna escuela coincide con la búsqueda.' : 'Se agregan cuando un dueño registra una cafetería en una escuela nueva.'}
          </p>
        </div>
      ) : (
        <div className="tarjeta tabla-scroll">
          <table className="tabla tabla-amplia">
            <thead>
              <tr>
                <th scope="col">Escuela</th>
                <th scope="col">Clave</th>
                <th scope="col">Ciudad</th>
                <th scope="col" className="num">
                  Cafeterías
                </th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((e) => (
                <tr key={e.id} className={e.activa ? '' : 'is-inactiva'}>
                  <td>
                    <span className="con-icono celda-principal">
                      <IconSchool size={17} /> {e.nombre}
                    </span>
                  </td>
                  <td>
                    <span className="chip">{e.clave}</span>
                  </td>
                  <td>{e.ciudad}</td>
                  <td className="num">{e.cafeterias?.length ?? 0}</td>
                  <td>
                    <label className="switch" title={e.activa ? 'Suspender' : 'Reactivar'}>
                      <input
                        type="checkbox"
                        checked={e.activa}
                        disabled={ocupada === e.id}
                        onChange={(ev) => (ev.target.checked ? cambiar(e, true) : setSuspendiendo(e))}
                        aria-label={e.activa ? `${e.nombre} está activa. Suspender` : `${e.nombre} está suspendida. Reactivar`}
                      />
                      <span className="switch-pista" aria-hidden="true" />
                      <span className="switch-texto">{e.activa ? 'Activa' : 'Suspendida'}</span>
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {suspendiendo && (
        <Modal
          titulo={`¿Suspender ${suspendiendo.nombre}?`}
          onClose={() => setSuspendiendo(null)}
          ancho="sm"
          pie={
            <>
              <button type="button" className="boton boton-secundario" onClick={() => setSuspendiendo(null)}>
                Cancelar
              </button>
              <button type="button" className="boton boton-peligro" onClick={() => cambiar(suspendiendo, false)}>
                Suspender
              </button>
            </>
          }
        >
          <p>Sus alumnos ya no podrán registrarse ni hacer pedidos hasta que la reactives.</p>
        </Modal>
      )}
    </section>
  )
}

export default Escuelas
