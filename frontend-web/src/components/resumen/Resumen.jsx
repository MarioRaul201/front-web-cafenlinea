import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import GraficaBarras from './GraficaBarras'
import { IconRefresh, IconStore } from '../Icons'
import { getPedidosCafeteria, getResumenNegocio } from '../../services/api'
import { formatPrice } from '../../utils/formato'
import { PERIODOS, calcularResumen, cambio, formatMinutos } from '../../utils/resumen'

const enteros = new Intl.NumberFormat('es-MX')
// "1 pedido", "3 pedidos"
const contar = (n, singular, plural = `${singular}s`) => `${enteros.format(n)} ${n === 1 ? singular : plural}`

// Tarjeta de una cifra: etiqueta, valor y (opcional) cambio contra el periodo anterior
const Cifra = ({ etiqueta, valor, delta = null, contra = '', detalle = null }) => {
  const sube = delta !== null && delta > 0.5
  const baja = delta !== null && delta < -0.5
  return (
    <div className="cifra">
      <span className="cifra-etiqueta">{etiqueta}</span>
      <strong className="cifra-valor">{valor}</strong>
      {delta !== null ? (
        <span className={`cifra-delta${sube ? ' is-sube' : baja ? ' is-baja' : ''}`}>
          <span aria-hidden="true">{sube ? '▲' : baja ? '▼' : '='}</span>{' '}
          {sube || baja ? `${Math.abs(delta).toFixed(0)}%` : 'Igual'} <span className="texto-muted">vs {contra}</span>
        </span>
      ) : (
        detalle && <span className="cifra-detalle texto-muted">{detalle}</span>
      )}
    </div>
  )
}

Cifra.propTypes = {
  etiqueta: PropTypes.string.isRequired,
  valor: PropTypes.node.isRequired,
  delta: PropTypes.number,
  contra: PropTypes.string,
  detalle: PropTypes.node,
}

// Histórico de todas las cafeterías del dueño (reporte del backend)
const TablaNegocio = ({ cafeteriaId }) => {
  const [filas, setFilas] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getResumenNegocio()
      .then(setFilas)
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <p className="texto-muted">No se pudo cargar el histórico: {error}</p>
  if (!filas) {
    return (
      <div className="tarjeta">
        {Array.from({ length: 3 }, (_, i) => (
          <span key={i} className="skeleton skeleton-line w-100 skeleton-fila" />
        ))}
      </div>
    )
  }
  if (filas.length === 0) return <p className="texto-muted">Aún no hay ventas registradas.</p>

  const ordenadas = [...filas].sort((a, b) => b.ingresos.monto - a.ingresos.monto || b.pedidos - a.pedidos)
  // Los ingresos se suman por moneda (no se mezclan)
  const totalesPorMoneda = filas.reduce((acc, f) => {
    acc[f.ingresos.moneda] = (acc[f.ingresos.moneda] ?? 0) + f.ingresos.monto
    return acc
  }, {})
  const suma = (campo) => filas.reduce((s, f) => s + f[campo], 0)

  return (
    <div className="tarjeta tabla-scroll">
      <table className="tabla tabla-amplia">
        <thead>
          <tr>
            <th scope="col">Cafetería</th>
            <th scope="col" className="num">
              Pedidos
            </th>
            <th scope="col" className="num">
              Entregados
            </th>
            <th scope="col" className="num">
              Cancelados
            </th>
            <th scope="col" className="num">
              Ticket promedio
            </th>
            <th scope="col" className="num">
              Ventas
            </th>
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((f) => (
            <tr key={f.cafeteriaId} className={f.cafeteriaId === cafeteriaId ? 'is-actual' : ''}>
              <td>
                <span className="con-icono celda-principal">
                  <IconStore size={16} /> {f.nombreCafeteria}
                </span>
              </td>
              <td className="num">{enteros.format(f.pedidos)}</td>
              <td className="num">{enteros.format(f.entregados)}</td>
              <td className="num">{enteros.format(f.cancelados)}</td>
              <td className="num">{formatPrice(f.ticketPromedio.monto, f.ticketPromedio.moneda)}</td>
              <td className="num">
                <strong>{formatPrice(f.ingresos.monto, f.ingresos.moneda)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
        {filas.length > 1 && (
          <tfoot>
            <tr>
              <th scope="row" className="texto-izq">
                Total
              </th>
              <td className="num">{enteros.format(suma('pedidos'))}</td>
              <td className="num">{enteros.format(suma('entregados'))}</td>
              <td className="num">{enteros.format(suma('cancelados'))}</td>
              <td className="num" />
              <td className="num">
                <strong>
                  {Object.entries(totalesPorMoneda)
                    .map(([moneda, monto]) => formatPrice(monto, moneda))
                    .join(' · ')}
                </strong>
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

TablaNegocio.propTypes = {
  cafeteriaId: PropTypes.string,
}

// Resumen de ventas de la cafetería. Se calcula con sus pedidos, así que también lo ve el vendedor.
export const Resumen = ({ cafeteria, esJefe = false }) => {
  const [pedidos, setPedidos] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [periodo, setPeriodo] = useState('hoy')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setPedidos(await getPedidosCafeteria(cafeteria.id))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }, [cafeteria.id])

  useEffect(() => {
    cargar()
  }, [cargar])

  const r = useMemo(() => (pedidos ? calcularResumen(pedidos, periodo) : null), [pedidos, periodo])
  const info = PERIODOS.find((p) => p.id === periodo)
  const precio = (monto) => formatPrice(monto, r?.moneda ?? 'MXN')
  const maxVendido = r?.masVendidos[0]?.unidades ?? 0

  return (
    <section className="vista" aria-labelledby="titulo-resumen">
      <div className="vista-header">
        <div>
          <h1 id="titulo-resumen" className="vista-titulo">
            Resumen
          </h1>
          <p className="vista-sub">Ventas y tiempos de {cafeteria.nombre}.</p>
        </div>
        <div className="vista-acciones">
          <div className="segmentado" role="group" aria-label="Periodo">
            {PERIODOS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={periodo === p.id ? 'active' : ''}
                aria-pressed={periodo === p.id}
                onClick={() => setPeriodo(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" className="icon-btn" onClick={cargar} aria-label="Actualizar" title="Actualizar" disabled={cargando}>
            <IconRefresh size={18} className={cargando ? 'girando' : ''} />
          </button>
        </div>
      </div>

      {error ? (
        <div className="empty-state is-error" role="alert">
          <p className="empty-title">No se pudo cargar el resumen</p>
          <p className="empty-text">{error}</p>
          <button type="button" className="boton boton-secundario" onClick={cargar}>
            Reintentar
          </button>
        </div>
      ) : !r ? (
        <div className="cifras">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="cifra">
              <span className="skeleton skeleton-line w-50" />
              <span className="skeleton skeleton-cifra" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="cifras">
            <Cifra
              etiqueta="Ventas"
              valor={precio(r.ventas)}
              delta={cambio(r.ventas, r.anterior.ventas)}
              contra={info.anterior}
            />
            <Cifra
              etiqueta="Pedidos"
              valor={enteros.format(r.pedidos)}
              delta={cambio(r.pedidos, r.anterior.pedidos)}
              contra={info.anterior}
            />
            <Cifra
              etiqueta="Ticket promedio"
              valor={r.ticket === null ? '—' : precio(r.ticket)}
              detalle={`${contar(r.entregados, 'entregado')} · ${contar(r.cancelados, 'cancelado')}`}
            />
            <Cifra
              etiqueta="Del pedido a la entrega"
              valor={formatMinutos(r.entregaMin)}
              detalle={
                r.medidos > 0
                  ? `Preparación: ${formatMinutos(r.preparacionMin)} · ${contar(r.medidos, 'pedido')}`
                  : 'Sin pedidos entregados en este periodo'
              }
            />
          </div>

          <div className="resumen-grid">
            <div className="tarjeta resumen-panel">
              <div className="resumen-panel-header">
                <h2>{r.porDia ? 'Pedidos por día' : 'Pedidos por hora'}</h2>
                {r.pico && (
                  <span className="texto-muted">
                    {r.porDia ? 'Día con más pedidos' : 'Hora pico'}: <strong className="texto-fuerte">{r.pico.etiqueta}</strong> (
                    {r.pico.valor})
                  </span>
                )}
              </div>
              {r.pedidos === 0 ? (
                <p className="resumen-vacio">Todavía no hay pedidos en este periodo.</p>
              ) : (
                <GraficaBarras
                  datos={r.barras}
                  titulo={r.porDia ? 'Pedidos por día' : 'Pedidos por hora'}
                  resaltar={r.pico?.clave}
                />
              )}
            </div>

            <div className="tarjeta resumen-panel">
              <div className="resumen-panel-header">
                <h2>Lo más vendido</h2>
                <span className="texto-muted">Piezas entregadas</span>
              </div>
              {r.masVendidos.length === 0 ? (
                <p className="resumen-vacio">Aún no hay pedidos entregados en este periodo.</p>
              ) : (
                <ol className="ranking">
                  {r.masVendidos.map((p, i) => (
                    <li key={p.nombre} title={`${p.unidades} piezas · ${precio(p.ingresos)}`}>
                      <span className="ranking-pos">{i + 1}</span>
                      <div className="ranking-info">
                        <div className="ranking-fila">
                          <span className="ranking-nombre">{p.nombre}</span>
                          <span className="ranking-valor">{enteros.format(p.unidades)}</span>
                        </div>
                        <span className="ranking-pista" aria-hidden="true">
                          <span style={{ width: `${(p.unidades / maxVendido) * 100}%` }} />
                        </span>
                        <span className="ranking-detalle texto-muted">{precio(p.ingresos)}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          {esJefe && (
            <div className="resumen-negocio">
              <div className="resumen-panel-header">
                <h2>Todas tus cafeterías</h2>
                <span className="texto-muted">Histórico desde que abriste</span>
              </div>
              <TablaNegocio cafeteriaId={cafeteria.id} />
            </div>
          )}
        </>
      )}
    </section>
  )
}

Resumen.propTypes = {
  cafeteria: PropTypes.shape({ id: PropTypes.string.isRequired, nombre: PropTypes.string.isRequired }).isRequired,
  esJefe: PropTypes.bool,
}

export default Resumen
