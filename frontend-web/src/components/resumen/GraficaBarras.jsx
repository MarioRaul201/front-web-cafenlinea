import { useState } from 'react'
import PropTypes from 'prop-types'

// Divisiones "redondas" del eje: 0, 2, 4… o 0, 5, 10…
const marcasDelEje = (maximo) => {
  if (maximo <= 0) return [0, 1]
  const pasos = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]
  const paso = pasos.find((p) => maximo / p <= 4) ?? Math.ceil(maximo / 4)
  const tope = Math.ceil(maximo / paso) * paso
  const marcas = []
  for (let v = 0; v <= tope; v += paso) marcas.push(v)
  return marcas
}

/**
 * Columnas de una sola serie, sin librerías: barra de 24 px como máximo con la punta
 * redondeada, eje con divisiones redondas, recuadro al pasar el mouse o con el teclado
 * y una tabla oculta con los mismos datos para lectores de pantalla.
 */
export const GraficaBarras = ({ datos, titulo, unidad = 'pedidos', resaltar = null, formatoValor = (v) => v }) => {
  const [activa, setActiva] = useState(null)
  const marcas = marcasDelEje(Math.max(...datos.map((d) => d.valor), 0))
  const tope = marcas[marcas.length - 1]
  // Con muchas columnas solo se rotula una de cada N, para que no se encimen (máximo 8)
  const cadaCuanto = Math.max(1, Math.ceil(datos.length / 8))

  return (
    <figure className="grafica" aria-label={titulo}>
      <div className="grafica-area">
        <div className="grafica-eje" aria-hidden="true">
          {[...marcas].reverse().map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="grafica-plano">
          <div className="grafica-rejilla" aria-hidden="true">
            {marcas.map((m) => (
              <span key={m} style={{ bottom: `${(m / tope) * 100}%` }} />
            ))}
          </div>
          <div className="grafica-columnas">
            {datos.map((d, i) => {
              const alto = tope > 0 ? (d.valor / tope) * 100 : 0
              const esActiva = activa === i
              return (
                <div
                  key={d.clave}
                  className={`grafica-col${esActiva ? ' is-activa' : ''}${resaltar === d.clave ? ' is-pico' : ''}`}
                  onMouseEnter={() => setActiva(i)}
                  onMouseLeave={() => setActiva(null)}
                  onFocus={() => setActiva(i)}
                  onBlur={() => setActiva(null)}
                  tabIndex={0}
                  aria-label={`${d.etiqueta}: ${formatoValor(d.valor)} ${unidad}`}
                >
                  {d.valor > 0 && <span className="grafica-barra" style={{ height: `${alto}%` }} />}
                  {esActiva && (
                    <span
                      className="grafica-tip"
                      role="tooltip"
                      // Encima de la barra, sin salirse por arriba de la gráfica
                      style={{ bottom: `min(calc(${alto}% + 8px), calc(100% - 52px))` }}
                    >
                      <strong>{formatoValor(d.valor)}</strong> {d.valor === 1 ? unidad.replace(/s$/, '') : unidad}
                      <small>{d.etiqueta}</small>
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="grafica-etiquetas" aria-hidden="true">
        {datos.map((d, i) => (
          <span key={d.clave}>{i % cadaCuanto === 0 ? d.etiqueta : ''}</span>
        ))}
      </div>

      <table className="solo-lectores">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Periodo</th>
            <th scope="col">{unidad}</th>
          </tr>
        </thead>
        <tbody>
          {datos.map((d) => (
            <tr key={d.clave}>
              <td>{d.etiqueta}</td>
              <td>{formatoValor(d.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

GraficaBarras.propTypes = {
  datos: PropTypes.arrayOf(
    PropTypes.shape({
      clave: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      etiqueta: PropTypes.string.isRequired,
      valor: PropTypes.number.isRequired,
    }),
  ).isRequired,
  titulo: PropTypes.string.isRequired,
  unidad: PropTypes.string,
  resaltar: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  formatoValor: PropTypes.func,
}

export default GraficaBarras
