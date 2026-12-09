import { IconArrowLeft } from '../Icons'

// Página para direcciones que no existen
export const NoEncontrado = () => (
  <section className="no-encontrado">
    <p className="no-encontrado-codigo">404</p>
    <h1>No encontramos esta página</h1>
    <p className="texto-muted">Puede que la dirección esté mal escrita o que la página ya no exista.</p>
    <a href="/#inicio" className="boton boton-primario">
      <IconArrowLeft size={17} /> Ir al inicio
    </a>
  </section>
)

export default NoEncontrado
