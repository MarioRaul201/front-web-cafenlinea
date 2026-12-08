import { useEffect } from 'react'
import PropTypes from 'prop-types'
import {
  IconBox,
  IconClipboard,
  IconCoffee,
  IconHistory,
  IconLogout,
  IconMenu,
  IconMoon,
  IconPlus,
  IconReceipt,
  IconStore,
  IconSun,
  IconUser,
  IconX,
} from './Icons'

const ETIQUETA_ROL = { JEFE: 'Dueño', VENDEDOR: 'Vendedor' }

// Barra lateral del panel. Dos niveles: lo del negocio (solo el dueño)
// y lo de la cafetería elegida (pedidos, historial y productos).
// En pantallas angostas se vuelve una barra superior con un menú desplegable.
export const Lateral = ({
  usuario,
  negocio = null,
  vista,
  onCambiarVista,
  cafeterias = [],
  cafeteriaId = null,
  onSelectCafeteria = () => {},
  nuevosPendientes = 0,
  theme = 'light',
  onToggleTheme = () => {},
  onLogout = () => {},
  abierta = false,
  onAbrir = () => {},
  onCerrar = () => {},
}) => {
  const esJefe = usuario.rol === 'JEFE'
  const cafeteriaActual = cafeterias.find((c) => c.id === cafeteriaId) ?? null

  // Esc cierra el menú en celular
  useEffect(() => {
    if (!abierta) return undefined
    const alTeclear = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierta, onCerrar])

  const ir = (id) => {
    onCambiarVista(id)
    onCerrar()
  }

  const enlace = (id, label, Icon, badge = 0) => (
    <li key={id}>
      <button
        type="button"
        className={`lateral-enlace${vista === id ? ' is-activo' : ''}`}
        aria-current={vista === id ? 'page' : undefined}
        onClick={() => ir(id)}
      >
        <Icon size={18} />
        <span>{label}</span>
        {badge > 0 && (
          <span className="lateral-badge" aria-label={`${badge} nuevos`}>
            {badge}
          </span>
        )}
      </button>
    </li>
  )

  return (
    <>
      {/* Barra superior solo en celular */}
      <header className="barra-movil">
        <button type="button" className="icon-btn icon-btn-lateral" onClick={onAbrir} aria-label="Abrir menú" aria-expanded={abierta}>
          <IconMenu size={20} />
        </button>
        <span className="barra-movil-titulo">
          <strong>{cafeteriaActual?.nombre ?? 'Café Express'}</strong>
          {cafeteriaActual?.escuela?.nombre && <small>{cafeteriaActual.escuela.nombre}</small>}
        </span>
        {nuevosPendientes > 0 && (
          <button type="button" className="barra-movil-nuevos" onClick={() => ir('pedidos')}>
            {nuevosPendientes} {nuevosPendientes === 1 ? 'nuevo' : 'nuevos'}
          </button>
        )}
      </header>

      {abierta && <div className="lateral-velo" onClick={onCerrar} aria-hidden="true" />}

      <aside className={`lateral${abierta ? ' is-abierta' : ''}`} aria-label="Navegación del panel">
        <div className="lateral-marca">
          <span className="brand-mark">
            <IconCoffee size={20} />
          </span>
          <span className="lateral-marca-texto">
            <strong>Café Express</strong>
            <small>{negocio?.nombre ?? 'Panel de cafetería'}</small>
          </span>
          <button type="button" className="icon-btn icon-btn-lateral lateral-cerrar" onClick={onCerrar} aria-label="Cerrar menú">
            <IconX size={18} />
          </button>
        </div>

        <nav className="lateral-nav">
          {esJefe && (
            <div className="lateral-grupo">
              <h2 className="lateral-titulo">Mi negocio</h2>
              <ul>
                {enlace('resumen', 'Resumen', IconReceipt)}
                {enlace('cafeterias', 'Cafeterías', IconStore)}
                {enlace('vendedores', 'Vendedores', IconUser)}
              </ul>
            </div>
          )}

          <div className="lateral-grupo">
            <h2 className="lateral-titulo">{esJefe ? 'Atendiendo' : 'Tu cafetería'}</h2>

            {esJefe && cafeterias.length > 1 ? (
              <ul className="lateral-cafeterias" aria-label="Elegir cafetería">
                {cafeterias.map((cafe) => (
                  <li key={cafe.id}>
                    <button
                      type="button"
                      className={`lateral-cafe${cafe.id === cafeteriaId ? ' is-elegida' : ''}`}
                      aria-pressed={cafe.id === cafeteriaId}
                      onClick={() => onSelectCafeteria(cafe.id)}
                    >
                      <span className="lateral-cafe-punto" aria-hidden="true" />
                      <span className="lateral-cafe-texto">
                        <strong>{cafe.nombre}</strong>
                        <small>
                          {cafe.escuela?.nombre ?? 'Sin escuela'}
                          {cafe.activa ? '' : ' · oculta'}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : cafeteriaActual ? (
              <p className="lateral-cafe-fija">
                <strong>{cafeteriaActual.nombre}</strong>
                <small>{cafeteriaActual.escuela?.nombre}</small>
              </p>
            ) : (
              esJefe && (
                <button type="button" className="lateral-enlace" onClick={() => ir('cafeterias')}>
                  <IconPlus size={18} />
                  <span>Registrar cafetería</span>
                </button>
              )
            )}

            {cafeteriaActual && (
              <ul>
                {enlace('pedidos', 'Pedidos', IconClipboard, nuevosPendientes)}
                {enlace('historial', 'Historial', IconHistory)}
                {enlace('productos', 'Productos', IconBox)}
              </ul>
            )}
          </div>
        </nav>

        <div className="lateral-pie">
          <div className="lateral-usuario" title={usuario.correo}>
            <span className="user-avatar">
              {usuario.fotoPerfilUrl ? <img src={usuario.fotoPerfilUrl} alt="" /> : usuario.nombre.charAt(0).toUpperCase()}
            </span>
            <span className="lateral-usuario-texto">
              <strong>{usuario.nombre}</strong>
              <small>{ETIQUETA_ROL[usuario.rol] ?? usuario.rol}</small>
            </span>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn-lateral"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Activar tema oscuro' : 'Activar tema claro'}
            title={theme === 'light' ? 'Tema oscuro' : 'Tema claro'}
          >
            {theme === 'light' ? <IconMoon size={18} /> : <IconSun size={18} />}
          </button>
          <button type="button" className="icon-btn icon-btn-lateral" onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión">
            <IconLogout size={18} />
          </button>
        </div>
      </aside>
    </>
  )
}

Lateral.propTypes = {
  usuario: PropTypes.shape({
    nombre: PropTypes.string.isRequired,
    correo: PropTypes.string,
    rol: PropTypes.string.isRequired,
    fotoPerfilUrl: PropTypes.string,
  }).isRequired,
  negocio: PropTypes.shape({ nombre: PropTypes.string }),
  vista: PropTypes.string.isRequired,
  onCambiarVista: PropTypes.func.isRequired,
  cafeterias: PropTypes.arrayOf(PropTypes.object),
  cafeteriaId: PropTypes.string,
  onSelectCafeteria: PropTypes.func,
  nuevosPendientes: PropTypes.number,
  theme: PropTypes.oneOf(['light', 'dark']),
  onToggleTheme: PropTypes.func,
  onLogout: PropTypes.func,
  abierta: PropTypes.bool,
  onAbrir: PropTypes.func,
  onCerrar: PropTypes.func,
}

export default Lateral
