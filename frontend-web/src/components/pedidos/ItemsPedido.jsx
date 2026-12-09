import PropTypes from 'prop-types'
import { IconNote } from '../Icons'
import { agruparPedido } from '../../utils/notasPedido'

// Platillos del pedido con sus extras y su nota debajo, y las notas generales al final
export const ItemsPedido = ({ pedido, grande = false }) => {
  const { renglones, generales } = agruparPedido(pedido)

  return (
    <>
      <ul className={`pedido-items${grande ? ' pedido-items-grande' : ''}`}>
        {renglones.map((r, i) => (
          <li key={`${r.nombre}-${i}`}>
            <span className="pedido-cantidad">{r.cantidad}×</span>
            <span className="pedido-producto">
              {r.nombre}
              {r.extras.length > 0 && (
                <span className="pedido-extras">
                  {r.extras.map((e) => (
                    <span key={e}>+ {e}</span>
                  ))}
                </span>
              )}
              {r.nota && <span className="pedido-nota-item">“{r.nota}”</span>}
            </span>
          </li>
        ))}
      </ul>

      {generales.length > 0 && (
        <p className={`pedido-notas${grande ? ' pedido-notas-grande' : ''}`}>
          <IconNote size={grande ? 16 : 14} />
          <span>{generales.join(' · ')}</span>
        </p>
      )}
    </>
  )
}

ItemsPedido.propTypes = {
  pedido: PropTypes.shape({
    items: PropTypes.arrayOf(PropTypes.object).isRequired,
    notas: PropTypes.string,
  }).isRequired,
  grande: PropTypes.bool,
}

export default ItemsPedido
