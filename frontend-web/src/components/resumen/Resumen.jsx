import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import * as api from '../../services/api'
import { formatPrice } from '../../utils/formato'
import { IconPlus, IconRefresh } from '../Icons'

const minutos = (valor) => (valor == null ? '—' : `${Math.round(valor)} min`)
const porcentaje = (parte, total) => (total > 0 ? Math.round((parte / total) * 100) : 0)

// Suma montos por moneda: si todas las cafeterías venden en MXN sale un solo total
const sumarPorMoneda = (filas, campo) =>
  filas.reduce((acc, f) => {
    const dinero = f[campo]
    if (!dinero) return acc
    acc[dinero.moneda] = (acc[dinero.moneda] ?? 0) + dinero.monto
    return acc
  }, {})

// Resumen del dueño: un "corte de caja" de todo el negocio y una fila por cafetería.
// Las cifras son acumuladas (el backend no filtra por fecha) y pueden tardar unos minutos en actualizarse.
export const Resumen = ({ negocio, onAbrirCafeteria, onRegistrarCafeteria }) => {
  const cafeterias = negocio?.cafeterias ?? []
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(true)

  const idsCafeterias = cafeterias.map((c) => c.id).join(',')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const ids = idsCafeterias ? idsCafeterias.split(',') : []
      const [resumen, vendedores, tiempos] = await Promise.all([
        api.getResumenNegocio(),
        api.getMisVendedores().catch(() => []),
        Promise.all(ids.map((id) => api.getTiemposCafeteria(id).catch(() => null))),
      ])
      setDatos({
        resumen,
        vendedores,
        tiempos: Object.fromEntries(ids.map((id, i) => [id, tiempos[i]])),
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }, [idsCafeterias])

  useEffect(() => {
    cargar()
  }, [cargar])

  // Una fila por cafetería, aunque todavía no tenga pedidos
  const filas = cafeterias.map((cafe) => {
    const r = datos?.resumen.find((x) => x.cafeteriaId === cafe.id)
    return {
      cafe,
      pedidos: r?.pedidos ?? 0,
      entregados: r?.entregados ?? 0,
      cancelados: r?.cancelados ?? 0,
      noRecogidos: r?.noRecogidos ?? 0,
      ingresos: r?.ingresos ?? null,
      ticketPromedio: r?.ticketPromedio ?? null,
      tiempos: datos?.tiempos[cafe.id] ?? null,
      vendedores: datos?.vendedores.filter((v) => v.cafeteriaId === cafe.id).length ?? 0,
    }
  })

  const total = filas.reduce(
    (acc, f) => ({
      pedidos: acc.pedidos + f.pedidos,
      entregados: acc.entregados + f.entregados,
      cancelados: acc.cancelados + f.cancelados,
      noRecogidos: acc.noRecogidos + f.noRecogidos,
    }),
    { pedidos: 0, entregados: 0, cancelados: 0, noRecogidos: 0 },
  )
  const ingresos = Object.entries(sumarPorMoneda(filas, 'ingresos'))
  const visibles = cafeterias.filter((c) => c.activa).length
  // Los no recogidos ya se cerraron: no cuentan como en curso
  const enCurso = total.pedidos - total.entregados - total.cancelados - total.noRecogidos

  return (
    <section className="vista" aria-labelledby="titulo-resumen">
      <div className="vista-header">
        <div>
          <h1 id="titulo-resumen" className="vista-titulo">
            Resumen
          </h1>
          <p className="vista-sub">Cifras acumuladas de todas tus cafeterías desde su primer pedido.</p>
        </div>
        <div className="vista-acciones">
          <button
            type="button"
            className="icon-btn"
            onClick={cargar}
            disabled={cargando}
            aria-label="Actualizar resumen"
            title="Actualizar resumen"
          >
            <IconRefresh size={18} className={cargando ? 'girando' : ''} />
          </button>
          <button type="button" className="boton boton-primario" onClick={onRegistrarCafeteria}>
            <IconPlus size={17} /> Registrar cafetería
          </button>
        </div>
      </div>

      {error && (
        <div className="alerta alerta-error" role="alert">
          No se pudo cargar el resumen: {error}
          <button type="button" className="boton boton-secundario boton-sm" onClick={cargar}>
            Reintentar
          </button>
        </div>
      )}

      <div className="resumen">
        <article className="corte" aria-label="Corte del negocio">
          <header className="corte-cabeza">
            <span className="corte-tipo">Corte del negocio</span>
            <strong className="corte-nombre">{negocio?.nombre ?? 'Tu negocio'}</strong>
          </header>

          <dl className="corte-lineas">
            <div>
              <dt>Cafeterías</dt>
              <dd>
                {cafeterias.length}
                <small>{visibles === cafeterias.length ? 'todas visibles' : `${visibles} visibles`}</small>
              </dd>
            </div>
            <div>
              <dt>Pedidos</dt>
              <dd>{cargando && !datos ? '…' : total.pedidos.toLocaleString('es-MX')}</dd>
            </div>
            <div>
              <dt>Entregados</dt>
              <dd>{cargando && !datos ? '…' : total.entregados.toLocaleString('es-MX')}</dd>
            </div>
            <div>
              <dt>Cancelados</dt>
              <dd>
                {cargando && !datos ? '…' : total.cancelados.toLocaleString('es-MX')}
                {total.pedidos > 0 && <small>{porcentaje(total.cancelados, total.pedidos)} %</small>}
              </dd>
            </div>
            {total.noRecogidos > 0 && (
              <div>
                <dt>No recogidos</dt>
                <dd>
                  {total.noRecogidos.toLocaleString('es-MX')}
                  <small>{porcentaje(total.noRecogidos, total.pedidos)} %</small>
                </dd>
              </div>
            )}
            {enCurso > 0 && (
              <div>
                <dt>En curso</dt>
                <dd>{enCurso.toLocaleString('es-MX')}</dd>
              </div>
            )}
          </dl>

          <div className="corte-total">
            <span>Ingresos</span>
            <strong>
              {cargando && !datos
                ? '…'
                : ingresos.length === 0
                  ? formatPrice(0)
                  : ingresos.map(([moneda, monto]) => <span key={moneda}>{formatPrice(monto, moneda)}</span>)}
            </strong>
          </div>
          <p className="corte-nota">Solo cuentan los pedidos entregados.</p>
        </article>

        <div className="resumen-detalle">
          <h2 className="resumen-subtitulo">Por cafetería</h2>

          {cafeterias.length === 0 ? (
            <div className="empty-state">
              <p className="empty-title">Aún no tienes cafeterías</p>
              <p className="empty-text">Registra la primera para empezar a recibir pedidos desde la app.</p>
              <button type="button" className="boton boton-primario" onClick={onRegistrarCafeteria}>
                Registrar cafetería
              </button>
            </div>
          ) : (
            <div className="tabla-scroll">
              <table className="tabla tabla-resumen">
                <thead>
                  <tr>
                    <th scope="col">Cafetería</th>
                    <th scope="col" className="num">Pedidos</th>
                    <th scope="col" className="num">Entregados</th>
                    <th scope="col" className="num">Cancelados</th>
                    <th scope="col" className="num">Ingresos</th>
                    <th scope="col" className="num">Ticket prom.</th>
                    <th scope="col" className="num">Preparación</th>
                    <th scope="col" className="num">Vendedores</th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((f) => (
                    <tr key={f.cafe.id}>
                      <th scope="row">
                        <span className="tabla-cafe">
                          <button
                            type="button"
                            className="tabla-cafe-enlace"
                            onClick={() => onAbrirCafeteria(f.cafe.id)}
                            title="Ver los pedidos de esta cafetería"
                          >
                            {f.cafe.nombre}
                          </button>
                          <small>
                            {f.cafe.escuela?.nombre ?? 'Sin escuela'}
                            {' · '}
                            <span className={f.cafe.activa ? 'texto-ok' : 'texto-error'}>
                              {f.cafe.activa ? 'Visible en la app' : 'Oculta'}
                            </span>
                          </small>
                        </span>
                      </th>
                      <td className="num">{datos ? f.pedidos : '…'}</td>
                      <td className="num">{datos ? f.entregados : '…'}</td>
                      <td className="num">
                        {datos ? f.cancelados : '…'}
                        {datos && f.pedidos > 0 && <small> {porcentaje(f.cancelados, f.pedidos)} %</small>}
                      </td>
                      <td className="num">{f.ingresos ? formatPrice(f.ingresos.monto, f.ingresos.moneda) : '—'}</td>
                      <td className="num">
                        {f.ticketPromedio && f.entregados > 0
                          ? formatPrice(f.ticketPromedio.monto, f.ticketPromedio.moneda)
                          : '—'}
                      </td>
                      <td className="num" title="Promedio de aceptado a listo">
                        {minutos(f.tiempos?.promedioPreparacionMin)}
                      </td>
                      <td className="num">{datos ? f.vendedores : '…'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {datos && total.pedidos === 0 && cafeterias.length > 0 && (
            <p className="resumen-aviso">
              Todavía no hay pedidos. Cuando los clientes pidan desde la app, aquí verás ventas, cancelaciones y
              tiempos de preparación.
            </p>
          )}
          {datos && total.pedidos > 0 && total.entregados === 0 && (
            <p className="resumen-aviso">
              Ningún pedido se ha entregado todavía, por eso no hay ingresos ni tiempos de preparación. Se calculan al
              marcar un pedido como entregado con su código de recogida.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

Resumen.propTypes = {
  negocio: PropTypes.shape({
    nombre: PropTypes.string,
    cafeterias: PropTypes.arrayOf(PropTypes.object),
  }),
  onAbrirCafeteria: PropTypes.func.isRequired,
  onRegistrarCafeteria: PropTypes.func.isRequired,
}

export default Resumen
