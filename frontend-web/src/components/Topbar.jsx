import PropTypes from 'prop-types'
import {
  IconBox,
  IconChart,
  IconClipboard,
  IconCoffee,
  IconCoin,
  IconHistory,
  IconLogout,
  IconMapPin,
  IconMoon,
  IconSchool,
  IconStore,
  IconSun,
  IconUser,
} from './Icons'
import { ETIQUETA_ROL } from '../utils/empresa'

// Todas las secciones posibles; cada rol muestra las suyas (ver VISTAS_POR_ROL en App)
const SECCIONES = {
  pedidos: { label: 'Pedidos', Icon: IconClipboard },
  historial: { label: 'Historial', Icon: IconHistory },
  productos: { label: 'Productos', Icon: IconBox },
  resumen: { label: 'Resumen', Icon: IconChart },
  cafeterias: { label: 'Cafeterías', Icon: IconStore },
  vendedores: { label: 'Vendedores', Icon: IconUser },
  negocios: { label: 'Negocios', Icon: IconStore },
  escuelas: { label: 'Escuelas', Icon: IconSchool },
  monedas: { label: 'Monedas', Icon: IconCoin },
}

export const Topbar = ({
  usuario,
  vistas: idsVistas,
  vista = null,
  onCambiarVista,
  cafeterias = [],
  cafeteriaId = null,
  onSelectCafeteria = () => {},
  insignias = {},
  theme = 'light',
  onToggleTheme = () => {},
  onAbrirCuenta = () => {},
  onLogout = () => {},
}) => {
  const esJefe = usuario.rol === 'JEFE'
  const esAdmin = usuario.rol === 'ADMIN_PLATAFORMA'
  const vistas = idsVistas.map((id) => ({ id, ...SECCIONES[id], badge: insignias[id] ?? 0 }))

  // Cafeterías agrupadas por escuela para el selector del jefe
  const porEscuela = cafeterias.reduce((grupos, cafe) => {
    const nombre = cafe.escuela?.nombre ?? 'Sin escuela'
    ;(grupos[nombre] ??= []).push(cafe)
    return grupos
  }, {})

  const cafeteriaActual = cafeterias.find((c) => c.id === cafeteriaId)

  return (
    <header className="topbar sticky-top">
      <div className="container-xxl topbar-inner">
        <a
          href={`#${idsVistas[0]}`}
          className="brand"
          aria-label="Cafe Online, panel"
          onClick={(e) => {
            e.preventDefault()
            onCambiarVista(idsVistas[0])
          }}
        >
          <span className="brand-mark">
            <IconCoffee size={22} />
          </span>
          <span className="brand-text">
            <span className="brand-name">Cafe Online</span>
            <span className="brand-tag">{esAdmin ? 'Administración' : 'Panel de cafetería'}</span>
          </span>
        </a>

        <div className="topbar-cafeteria">
          {esJefe && cafeterias.length > 0 ? (
            <div className="select-wrap">
              <IconMapPin size={18} className="select-icon" />
              <select
                className="cafeteria-select"
                value={cafeteriaId ?? ''}
                onChange={(e) => onSelectCafeteria(e.target.value)}
                aria-label="Cafetería"
              >
                {Object.entries(porEscuela).map(([escuela, lista]) => (
                  <optgroup key={escuela} label={escuela}>
                    {lista.map((cafe) => (
                      <option key={cafe.id} value={cafe.id}>
                        {cafe.nombre}
                        {cafe.activa ? '' : ' (oculta)'}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          ) : (
            cafeteriaActual && (
              <div className="cafeteria-fija">
                <IconMapPin size={18} />
                <span>
                  <strong>{cafeteriaActual.nombre}</strong>
                  <small>{cafeteriaActual.escuela?.nombre}</small>
                </span>
              </div>
            )
          )}
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Activar tema oscuro' : 'Activar tema claro'}
            title={theme === 'light' ? 'Tema oscuro' : 'Tema claro'}
          >
            {theme === 'light' ? <IconMoon size={19} /> : <IconSun size={19} />}
          </button>

          <button
            type="button"
            className="user-chip"
            title={`${usuario.correo} · Mi cuenta`}
            onClick={onAbrirCuenta}
            aria-label={`Mi cuenta: ${usuario.nombre}`}
          >
            <span className="user-avatar">
              {usuario.fotoPerfilUrl ? (
                <img src={usuario.fotoPerfilUrl} alt="" />
              ) : (
                usuario.nombre.charAt(0).toUpperCase()
              )}
            </span>
            <span className="user-text d-none d-md-flex">
              <strong>{usuario.nombre}</strong>
              <small>{ETIQUETA_ROL[usuario.rol] ?? usuario.rol}</small>
            </span>
          </button>

          <button type="button" className="icon-btn" onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión">
            <IconLogout size={19} />
          </button>
        </div>
      </div>

      <nav className="container-xxl tabs" aria-label="Secciones del panel">
        {vistas.map(({ id, label, Icon, badge }) => (
          <button
            key={id}
            type="button"
            className={`tab${vista === id ? ' active' : ''}`}
            aria-current={vista === id ? 'page' : undefined}
            onClick={() => onCambiarVista(id)}
          >
            <Icon size={17} />
            <span>{label}</span>
            {badge > 0 && <span className="tab-badge">{badge}</span>}
          </button>
        ))}
      </nav>
    </header>
  )
}

Topbar.propTypes = {
  usuario: PropTypes.shape({
    nombre: PropTypes.string.isRequired,
    correo: PropTypes.string,
    rol: PropTypes.string.isRequired,
    fotoPerfilUrl: PropTypes.string,
  }).isRequired,
  vistas: PropTypes.arrayOf(PropTypes.string).isRequired,
  vista: PropTypes.string,
  onCambiarVista: PropTypes.func.isRequired,
  cafeterias: PropTypes.arrayOf(PropTypes.object),
  cafeteriaId: PropTypes.string,
  onSelectCafeteria: PropTypes.func,
  insignias: PropTypes.objectOf(PropTypes.number),
  theme: PropTypes.oneOf(['light', 'dark']),
  onToggleTheme: PropTypes.func,
  onAbrirCuenta: PropTypes.func,
  onLogout: PropTypes.func,
}

export default Topbar
