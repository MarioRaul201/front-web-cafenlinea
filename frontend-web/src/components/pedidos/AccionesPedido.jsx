import { useState } from 'react'
import PropTypes from 'prop-types'
import Modal from '../Modal'
import { actualizarEstadoPedido } from '../../services/api'
import { ACCIONES, ACCIONES_DE_CIERRE, MOTIVOS_RAPIDOS, transicionesDe } from '../../utils/estados'
import { folio } from '../../utils/formato'

// Mismo máximo que valida el backend
const MOTIVO_MAX = 200

const TEXTOS_CIERRE = {
  CANCELADO: {
    titulo: (f) => `¿Cancelar el pedido ${f}?`,
    explicacion:
      'El alumno verá su pedido como cancelado y las existencias de los productos se regresan al inventario. No se puede deshacer.',
    boton: 'Sí, cancelar',
    enviando: 'Cancelando…',
  },
  NO_RECOGIDO: {
    titulo: (f) => `¿El pedido ${f} no se recogió?`,
    explicacion:
      'Se cierra sin entregarlo y sale del tablero. Las existencias no se regresan, porque ya se preparó. No se puede deshacer.',
    boton: 'Sí, cerrar pedido',
    enviando: 'Cerrando…',
  },
}

// Botones para avanzar un pedido según las transiciones del catálogo de estados.
// ENTREGADO pide el código de recogida del alumno; cancelar y "no lo recogieron" piden
// confirmación y un motivo opcional que le llega al alumno.
export const AccionesPedido = ({ pedido, estados, onActualizado, compacto = false }) => {
  const [enviando, setEnviando] = useState(null)
  const [error, setError] = useState(null)
  const [dialogo, setDialogo] = useState(null) // 'ENTREGADO' | 'CANCELADO' | 'NO_RECOGIDO' | null
  const [codigo, setCodigo] = useState('')
  const [motivo, setMotivo] = useState('')

  const transiciones = transicionesDe(estados, pedido.estado)
  if (transiciones.length === 0) return null

  const avanzar = async (nuevoEstado, { codigoRecogida = null, motivo: motivoCierre = null } = {}) => {
    setEnviando(nuevoEstado)
    setError(null)
    try {
      const actualizado = await actualizarEstadoPedido(pedido.id, nuevoEstado, codigoRecogida, motivoCierre)
      cerrar()
      onActualizado(actualizado)
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(null)
    }
  }

  const alPulsar = (estado) => {
    setError(null)
    if (estado === 'ENTREGADO' || ACCIONES_DE_CIERRE.includes(estado)) setDialogo(estado)
    else avanzar(estado)
  }

  function cerrar() {
    setDialogo(null)
    setCodigo('')
    setMotivo('')
    setError(null)
  }

  const principales = transiciones.filter((t) => !ACCIONES_DE_CIERRE.includes(t))
  const deCierre = ACCIONES_DE_CIERRE.filter((t) => transiciones.includes(t))
  const textos = TEXTOS_CIERRE[dialogo]

  return (
    <>
      <div className={`acciones${compacto ? ' acciones-compactas' : ''}`}>
        {principales.map((estado) => (
          <button
            key={estado}
            type="button"
            className="boton boton-primario"
            onClick={() => alPulsar(estado)}
            disabled={enviando !== null}
          >
            {enviando === estado ? 'Guardando…' : ACCIONES[estado] ?? estado}
          </button>
        ))}
        {deCierre.map((estado) => (
          <button
            key={estado}
            type="button"
            className={estado === 'CANCELADO' ? 'boton boton-peligro-suave' : 'boton boton-texto boton-cierre'}
            onClick={() => alPulsar(estado)}
            disabled={enviando !== null}
          >
            {ACCIONES[estado] ?? estado}
          </button>
        ))}
      </div>
      {error && !dialogo && (
        <p className="texto-error" role="alert">
          {error}
        </p>
      )}

      {dialogo === 'ENTREGADO' && (
        <Modal
          titulo={`Entregar pedido ${folio(pedido.id)}`}
          subtitulo={pedido.cliente?.nombre ? `Para ${pedido.cliente.nombre}` : null}
          onClose={cerrar}
          ancho="sm"
          pie={
            <>
              <button type="button" className="boton boton-secundario" onClick={cerrar}>
                Volver
              </button>
              <button
                type="submit"
                form={`entrega-${pedido.id}`}
                className="boton boton-primario"
                disabled={enviando !== null || codigo.trim().length === 0}
              >
                {enviando ? 'Verificando…' : 'Confirmar entrega'}
              </button>
            </>
          }
        >
          <form
            id={`entrega-${pedido.id}`}
            onSubmit={(e) => {
              e.preventDefault()
              avanzar('ENTREGADO', { codigoRecogida: codigo.trim() })
            }}
          >
            <p className="texto-muted">
              Pide al alumno el código de recogida de 4 dígitos que le aparece en la app y escríbelo aquí.
            </p>
            <label className="campo">
              <span className="campo-label">Código de recogida</span>
              <input
                className="input input-codigo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\s/g, '').toUpperCase().slice(0, 8))}
                autoFocus
                autoComplete="off"
                inputMode="numeric"
                placeholder="Ej. 4821"
              />
            </label>
            {error && (
              <div className="alerta alerta-error" role="alert">
                {error}
              </div>
            )}
          </form>
        </Modal>
      )}

      {textos && (
        <Modal
          titulo={textos.titulo(folio(pedido.id))}
          subtitulo={pedido.cliente?.nombre ?? null}
          onClose={cerrar}
          pie={
            <>
              <button type="button" className="boton boton-secundario" onClick={cerrar}>
                No, volver
              </button>
              <button
                type="submit"
                form={`cierre-${pedido.id}`}
                className="boton boton-peligro"
                disabled={enviando !== null}
              >
                {enviando ? textos.enviando : textos.boton}
              </button>
            </>
          }
        >
          <form
            id={`cierre-${pedido.id}`}
            onSubmit={(e) => {
              e.preventDefault()
              avanzar(dialogo, { motivo: motivo.trim() || null })
            }}
          >
            <p className="texto-muted">{textos.explicacion}</p>
            <fieldset className="campo motivo-cierre">
              <legend className="campo-label">Motivo (opcional)</legend>
              <div className="opciones">
                {MOTIVOS_RAPIDOS[dialogo].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`opcion${motivo === m ? ' is-activa' : ''}`}
                    aria-pressed={motivo === m}
                    onClick={() => setMotivo(motivo === m ? '' : m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <input
                className="input"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value.slice(0, MOTIVO_MAX))}
                placeholder="O escribe otro motivo"
                maxLength={MOTIVO_MAX}
                aria-label="Motivo"
              />
              <span className="campo-sub">El alumno lo verá en el aviso de su pedido.</span>
            </fieldset>
            {error && (
              <div className="alerta alerta-error" role="alert">
                {error}
              </div>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}

AccionesPedido.propTypes = {
  pedido: PropTypes.shape({
    id: PropTypes.string.isRequired,
    estado: PropTypes.string.isRequired,
    cliente: PropTypes.shape({ nombre: PropTypes.string }),
  }).isRequired,
  estados: PropTypes.arrayOf(PropTypes.object).isRequired,
  onActualizado: PropTypes.func.isRequired,
  compacto: PropTypes.bool,
}

export default AccionesPedido
