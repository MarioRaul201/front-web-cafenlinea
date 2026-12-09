import { useState } from 'react'
import PropTypes from 'prop-types'
import TarjetaPedido from './TarjetaPedido'
import DetallePedido from './DetallePedido'
import Modal from '../Modal'
import { IconBell, IconHistory, IconRefresh } from '../Icons'
import useAhora from '../../hooks/useAhora'
import { actualizarEstadoPedido } from '../../services/api'
import { COLUMNAS, esDeHoy, transicionesDe } from '../../utils/estados'
import { formatHora } from '../../utils/formato'

const MOTIVO_VIEJO = 'Pedido de un día anterior'

// Cierra de una vez los pedidos de días anteriores: los listos quedan como "no recogidos"
// (si el backend ya tiene ese estado) y los que nunca se atendieron se cancelan.
const CerrarAnteriores = ({ anteriores, estados, onClose, onTerminado }) => {
  const sePuede = (p, estado) => transicionesDe(estados, p.estado).includes(estado)
  const noRecogidos = anteriores.filter((p) => sePuede(p, 'NO_RECOGIDO'))
  const cancelables = anteriores.filter((p) => sePuede(p, 'CANCELADO'))
  const quedan = anteriores.length - noRecogidos.length - cancelables.length
  const total = noRecogidos.length + cancelables.length

  const [hechos, setHechos] = useState(0)
  const [trabajando, setTrabajando] = useState(false)
  const [errores, setErrores] = useState([])

  const cerrar = async () => {
    setTrabajando(true)
    const fallas = []
    const tareas = [
      ...noRecogidos.map((p) => () => actualizarEstadoPedido(p.id, 'NO_RECOGIDO', null, MOTIVO_VIEJO)),
      ...cancelables.map((p) => () => actualizarEstadoPedido(p.id, 'CANCELADO', null, MOTIVO_VIEJO)),
    ]
    // Uno por uno, para no saturar al servidor
    for (const tarea of tareas) {
      try {
        await tarea()
      } catch (err) {
        fallas.push(err.message)
      }
      setHechos((n) => n + 1)
    }
    setErrores(fallas)
    setTrabajando(false)
    if (fallas.length === 0) onTerminado()
  }

  return (
    <Modal
      titulo="Cerrar pedidos de días anteriores"
      onClose={trabajando ? () => {} : onClose}
      ancho="sm"
      pie={
        <>
          <button type="button" className="boton boton-secundario" onClick={onClose} disabled={trabajando}>
            {errores.length > 0 ? 'Cerrar' : 'Volver'}
          </button>
          {errores.length === 0 && (
            <button type="button" className="boton boton-peligro" onClick={cerrar} disabled={trabajando || total === 0}>
              {trabajando ? `Cerrando ${hechos} de ${total}…` : `Cerrar ${total} ${total === 1 ? 'pedido' : 'pedidos'}`}
            </button>
          )}
        </>
      }
    >
      <ul className="lista-cierre">
        {noRecogidos.length > 0 && (
          <li>
            <strong>{noRecogidos.length}</strong> listos se marcarán como <strong>no recogidos</strong>. Las
            existencias no se regresan.
          </li>
        )}
        {cancelables.length > 0 && (
          <li>
            <strong>{cancelables.length}</strong> que nunca se prepararon se <strong>cancelarán</strong> y sus existencias
            regresan al inventario.
          </li>
        )}
        {quedan > 0 && (
          <li className="texto-muted">
            {quedan} se quedan en el tablero: cámbialos a mano (por ejemplo, márcalos como listos primero).
          </li>
        )}
      </ul>
      <p className="campo-sub">Cada alumno recibe el aviso con el motivo “{MOTIVO_VIEJO}”. No se puede deshacer.</p>
      {errores.length > 0 && (
        <div className="alerta alerta-error" role="alert">
          No se pudieron cerrar {errores.length}: {errores[0]}
        </div>
      )}
    </Modal>
  )
}

CerrarAnteriores.propTypes = {
  anteriores: PropTypes.arrayOf(PropTypes.object).isRequired,
  estados: PropTypes.arrayOf(PropTypes.object).isRequired,
  onClose: PropTypes.func.isRequired,
  onTerminado: PropTypes.func.isRequired,
}

const SkeletonPedido = () => (
  <div className="pedido-card is-skeleton" aria-hidden="true">
    <span className="skeleton skeleton-line w-25" />
    <span className="skeleton skeleton-line w-75" />
    <span className="skeleton skeleton-line w-100" />
    <span className="skeleton skeleton-line w-50" />
  </div>
)

export const TableroPedidos = ({ cola, estados, cafeteria, usuarioId, sonido, onToggleSonido }) => {
  const ahora = useAhora(20000)
  const [seleccionado, setSeleccionado] = useState(null)
  // Los pedidos de días anteriores se esconden para que el tablero sea solo el de hoy
  const [verAnteriores, setVerAnteriores] = useState(false)
  const [cerrandoAnteriores, setCerrandoAnteriores] = useState(false)
  const { pedidos: todos, cargando, error, actualizadoEn, nuevos, nuevosPendientes } = cola

  // El detalle muestra la versión más reciente que trae el sondeo
  const pedidoAbierto = seleccionado
    ? todos.find((p) => p.id === seleccionado.id) ?? seleccionado
    : null

  const abrir = (pedido) => {
    cola.marcarVisto(pedido.id)
    setSeleccionado(pedido)
  }

  const alActualizar = (pedido) => {
    cola.marcarVisto(pedido.id)
    cola.reemplazarPedido(pedido)
    setSeleccionado((actual) => (actual?.id === pedido.id ? pedido : actual))
  }

  const hoy = new Date(ahora)
  const anteriores = todos.filter((p) => !esDeHoy(p, hoy))
  const pedidos = verAnteriores ? todos : todos.filter((p) => esDeHoy(p, hoy))
  const porEstado = (clave) => pedidos.filter((p) => p.estado === clave)
  const cargaInicial = cargando && actualizadoEn === null

  return (
    <section className="vista" aria-labelledby="titulo-pedidos">
      <div className="vista-header">
        <div>
          <h1 id="titulo-pedidos" className="vista-titulo">
            Pedidos
          </h1>
          <p className="vista-sub">
            {cafeteria?.nombre}
            {actualizadoEn && (
              <span className="en-vivo">
                <span className="en-vivo-punto" aria-hidden="true" /> En vivo · {formatHora(new Date(actualizadoEn).toISOString())}
              </span>
            )}
          </p>
        </div>
        <div className="vista-acciones">
          {nuevosPendientes > 0 && (
            <button type="button" className="boton boton-secundario" onClick={cola.marcarTodosVistos}>
              Marcar {nuevosPendientes} como vistos
            </button>
          )}
          <button
            type="button"
            className={`icon-btn${sonido ? ' is-on' : ''}`}
            onClick={onToggleSonido}
            aria-pressed={sonido}
            aria-label={sonido ? 'Silenciar aviso de pedidos nuevos' : 'Activar sonido de pedidos nuevos'}
            title={sonido ? 'Sonido activado' : 'Sonido desactivado'}
          >
            <IconBell size={18} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => cola.recargar()}
            aria-label="Actualizar ahora"
            title="Actualizar ahora"
            disabled={cargando}
          >
            <IconRefresh size={18} className={cargando ? 'girando' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div className="alerta alerta-error" role="alert">
          No se pudo actualizar la cola: {error}. Se vuelve a intentar en unos segundos.
        </div>
      )}

      {anteriores.length > 0 && (
        <div className="aviso-anteriores" role="status">
          <IconHistory size={18} />
          <span>
            <strong>
              {anteriores.length} {anteriores.length === 1 ? 'pedido de un día anterior' : 'pedidos de días anteriores'}
            </strong>{' '}
            {verAnteriores ? 'se muestran en el tablero.' : 'no se muestran.'}
          </span>
          <div className="aviso-anteriores-acciones">
            <button type="button" className="boton boton-texto boton-mini" onClick={() => setVerAnteriores((v) => !v)}>
              {verAnteriores ? 'Ver solo los de hoy' : 'Mostrarlos'}
            </button>
            <button type="button" className="boton boton-secundario boton-mini" onClick={() => setCerrandoAnteriores(true)}>
              Cerrar pedidos viejos
            </button>
          </div>
        </div>
      )}

      <div className="tablero">
        {COLUMNAS.map((col) => {
          const lista = porEstado(col.clave)
          return (
            <section key={col.clave} className={`columna columna-${col.clave.toLowerCase()}`} aria-label={col.titulo}>
              <header className="columna-header">
                <h2>{col.titulo}</h2>
                <span className="columna-count">{cargaInicial ? '–' : lista.length}</span>
                <small>{col.ayuda}</small>
              </header>
              <div className="columna-body">
                {cargaInicial ? (
                  <>
                    <SkeletonPedido />
                    <SkeletonPedido />
                  </>
                ) : lista.length === 0 ? (
                  <p className="columna-vacia">Sin pedidos</p>
                ) : (
                  lista.map((pedido) => (
                    <TarjetaPedido
                      key={pedido.id}
                      pedido={pedido}
                      estados={estados}
                      ahora={ahora}
                      esNuevo={nuevos.has(pedido.id)}
                      onAbrir={abrir}
                      onActualizado={alActualizar}
                    />
                  ))
                )}
              </div>
            </section>
          )
        })}
      </div>

      {cerrandoAnteriores && (
        <CerrarAnteriores
          anteriores={anteriores}
          estados={estados}
          onClose={() => {
            setCerrandoAnteriores(false)
            cola.recargar()
          }}
          onTerminado={() => {
            setCerrandoAnteriores(false)
            cola.recargar()
          }}
        />
      )}

      {pedidoAbierto && (
        <DetallePedido
          pedido={pedidoAbierto}
          estados={estados}
          usuarioActualId={usuarioId}
          onClose={() => setSeleccionado(null)}
          onActualizado={alActualizar}
        />
      )}
    </section>
  )
}

TableroPedidos.propTypes = {
  cola: PropTypes.shape({
    pedidos: PropTypes.array.isRequired,
    cargando: PropTypes.bool,
    error: PropTypes.string,
    actualizadoEn: PropTypes.number,
    nuevos: PropTypes.instanceOf(Set).isRequired,
    nuevosPendientes: PropTypes.number,
    recargar: PropTypes.func.isRequired,
    marcarVisto: PropTypes.func.isRequired,
    marcarTodosVistos: PropTypes.func.isRequired,
    reemplazarPedido: PropTypes.func.isRequired,
  }).isRequired,
  estados: PropTypes.arrayOf(PropTypes.object).isRequired,
  cafeteria: PropTypes.shape({ nombre: PropTypes.string }),
  usuarioId: PropTypes.string,
  sonido: PropTypes.bool,
  onToggleSonido: PropTypes.func,
}

export default TableroPedidos
