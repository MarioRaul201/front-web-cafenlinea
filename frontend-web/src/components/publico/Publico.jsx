import PropTypes from 'prop-types'
import { IconChat, IconCoffee, IconMail, IconMoon, IconSun } from '../Icons'
import { CONTACTO } from '../../utils/empresa'
import { irASeccion } from '../../utils/navegacion'

const SECCIONES = [
  { id: 'como-funciona', label: 'Cómo funciona' },
  { id: 'cafeterias', label: 'Para cafeterías' },
  { id: 'preguntas', label: 'Preguntas' },
]

// Marco de las páginas públicas: encabezado con navegación y pie con contacto y legales
export const Publico = ({ children, theme, onToggleTheme }) => (
  <div className="publico">
    <header className="publico-header">
      <div className="publico-contenedor publico-header-inner">
        <a href="#inicio" className="brand" aria-label="Cafe Online, inicio">
          <span className="brand-mark">
            <IconCoffee size={22} />
          </span>
          <span className="brand-name">Cafe Online</span>
        </a>
        <nav className="publico-nav" aria-label="Secciones">
          {SECCIONES.map((s) => (
            <button key={s.id} type="button" className="publico-nav-link" onClick={() => irASeccion(s.id)}>
              {s.label}
            </button>
          ))}
        </nav>
        <div className="publico-header-acciones">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Activar tema oscuro' : 'Activar tema claro'}
            title={theme === 'light' ? 'Tema oscuro' : 'Tema claro'}
          >
            {theme === 'light' ? <IconMoon size={19} /> : <IconSun size={19} />}
          </button>
          <a href="#entrar" className="boton boton-texto publico-entrar">
            Entrar
          </a>
          <a href="#registro" className="boton boton-primario">
            Registra tu cafetería
          </a>
        </div>
      </div>
    </header>

    <main className="publico-main">{children}</main>

    <footer className="publico-footer">
      <div className="publico-contenedor publico-footer-grid">
        <div className="publico-footer-marca">
          <span className="brand">
            <span className="brand-mark">
              <IconCoffee size={22} />
            </span>
            <span className="brand-name">Cafe Online</span>
          </span>
          <p>Pedidos para las cafeterías de tu escuela: pide desde la app y recoge sin hacer fila.</p>
        </div>
        <div>
          <h2 className="publico-footer-titulo">Cafeterías</h2>
          <ul>
            <li>
              <a href="#registro">Registra tu cafetería</a>
            </li>
            <li>
              <a href="#entrar">Entrar al panel</a>
            </li>
            <li>
              <a href="#recuperar">Recuperar contraseña</a>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="publico-footer-titulo">Legal</h2>
          <ul>
            <li>
              <a href="#terminos">Términos y condiciones</a>
            </li>
            <li>
              <a href="#privacidad">Aviso de privacidad</a>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="publico-footer-titulo">Contacto</h2>
          <ul>
            <li>
              <a href={`mailto:${CONTACTO.correo}`} className="con-icono">
                <IconMail size={16} /> {CONTACTO.correo}
              </a>
            </li>
            <li>
              <a href={CONTACTO.whatsappUrl} target="_blank" rel="noreferrer" className="con-icono">
                <IconChat size={16} /> WhatsApp {CONTACTO.whatsapp}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="publico-contenedor publico-footer-legal">
        <span>© {new Date().getFullYear()} Cafe Online. Proyecto académico.</span>
        <span>Hecho para las cafeterías escolares de México.</span>
      </div>
    </footer>
  </div>
)

Publico.propTypes = {
  children: PropTypes.node.isRequired,
  theme: PropTypes.oneOf(['light', 'dark']).isRequired,
  onToggleTheme: PropTypes.func.isRequired,
}

export default Publico
