import { useEffect } from 'react'
import PropTypes from 'prop-types'
import {
  IconBox,
  IconChart,
  IconClipboard,
  IconCoffee,
  IconCoin,
  IconHistory,
  IconLogout,
  IconMenu,
  IconMoon,
  IconPlus,
  IconReceipt,
  IconSchool,
  IconStore,
  IconSun,
  IconUser,
  IconX,
} from './Icons'
import { ETIQUETA_ROL } from '../utils/empresa'

// Todas las secciones posibles; cada rol muestra las suyas (VISTAS_POR_ROL en App)
const SECCIONES = {
  resumen: ['Resumen', IconReceipt],
  cafeterias: ['Cafeterías', IconStore],
  vendedores: ['Vendedores', IconUser],
  pedidos: ['Pedidos', IconClipboard],
  historial: ['Historial', IconHistory],
  productos: ['Productos', IconBox],
  ventas: ['Ventas', IconChart],
  negocios: ['Negocios', IconStore],
  escuelas: ['Escuelas', IconSchool],
  monedas: ['Monedas', IconCoin],
}
const DEL_NEGOCIO = ['resumen', 'cafeterias', 'vendedores']
const DE_LA_CAFETERIA = ['pedidos', 'historial', 'productos', 'ventas']
const DE_LA_PLATAFORMA = ['negocios', 'escuelas', 'monedas']

// Barra lateral del panel. Dos niveles: lo del negocio (solo el dueño)
// y lo de la cafetería elegida (pedidos, historial, productos y ventas).
// El administrador ve las secciones de la plataforma.
// En pantallas angostas se vuelve una barra superior con un menú desplegable.
export const Lateral = ({
  usuario,
  negocio = null,
  vistas = [],
  vista = null,
  onCambiarVista,
  cafeterias = [],
  cafeteriaId = null,
  onSelectCafeteria = () => {},
  insignias = {},
  theme = 'light',
  onToggleTheme = () => {},
  onLogout = () => {},
  onAbrirCuenta = () => {},
  abierta = false,
  onAbrir = () => {},
  onCerrar = () => {},
}) => {
  const esJefe = usuario.rol === 'JEFE'
  const esAdmin = usuario.rol === 'ADMIN_PLATAFORMA'
  const nuevosPendientes = insignias.pedidos ?? 0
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

  // Enlaces de un grupo, solo los que tiene el rol
  const enlaces = (ids) => ids.filter((id) => vistas.includes(id)).map((id) => enlace(id, ...SECCIONES[id], insignias[id] ?? 0))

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
          <span className="lateral-badge" aria-label={`${badge} ${id === 'negocios' ? 'por revisar' : 'nuevos'}`}>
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
          <strong>{cafeteriaActual?.nombre ?? (esAdmin ? 'Administración' : 'Cafe Online')}</strong>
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
            <strong>Cafe Online</strong>
            <small>{esAdmin ? 'Administración' : (negocio?.nombre ?? 'Panel de cafetería')}</small>
          </span>
          <button type="button" className="icon-btn icon-btn-lateral lateral-cerrar" onClick={onCerrar} aria-label="Cerrar menú">
            <IconX size={18} />
          </button>
        </div>

        <nav className="lateral-nav">
          {esAdmin && (
            <div className="lateral-grupo">
              <h2 className="lateral-titulo">Plataforma</h2>
              <ul>{enlaces(DE_LA_PLATAFORMA)}</ul>
            </div>
          )}

          {esJefe && (
            <div className="lateral-grupo">
              <h2 className="lateral-titulo">Mi negocio</h2>
              <ul>{enlaces(DEL_NEGOCIO)}</ul>
            </div>
          )}

          {!esAdmin && (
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

            {cafeteriaActual && <ul>{enlaces(DE_LA_CAFETERIA)}</ul>}
          </div>
          )}
        </nav>

        <div className="lateral-pie">
          <button
            type="button"
            className="lateral-usuario"
            title={`${usuario.correo} · Mi cuenta`}
            aria-label={`Mi cuenta: ${usuario.nombre}`}
            onClick={() => {
              onAbrirCuenta()
              onCerrar()
            }}
          >
            <span className="user-avatar">
              {usuario.fotoPerfilUrl ? <img src={usuario.fotoPerfilUrl} alt="" /> : usuario.nombre.charAt(0).toUpperCase()}
            </span>
            <span className="lateral-usuario-texto">
              <strong>{usuario.nombre}</strong>
              <small>{ETIQUETA_ROL[usuario.rol] ?? usuario.rol}</small>
            </span>
          </button>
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
        <p className="lateral-legal">
          <a href="#terminos" onClick={onCerrar}>
            Términos
          </a>{' '}
          ·{' '}
          <a href="#privacidad" onClick={onCerrar}>
            Privacidad
          </a>
        </p>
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
  vistas: PropTypes.arrayOf(PropTypes.string),
  vista: PropTypes.string,
  onCambiarVista: PropTypes.func.isRequired,
  cafeterias: PropTypes.arrayOf(PropTypes.object),
  cafeteriaId: PropTypes.string,
  onSelectCafeteria: PropTypes.func,
  insignias: PropTypes.objectOf(PropTypes.number),
  theme: PropTypes.oneOf(['light', 'dark']),
  onToggleTheme: PropTypes.func,
  onLogout: PropTypes.func,
  onAbrirCuenta: PropTypes.func,
  abierta: PropTypes.bool,
  onAbrir: PropTypes.func,
  onCerrar: PropTypes.func,
}

export default Lateral
