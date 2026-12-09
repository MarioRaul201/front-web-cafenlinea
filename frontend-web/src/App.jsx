import { useCallback, useEffect, useState } from 'react'
import Login from './components/Login'
import Lateral from './components/Lateral'
import AvisoNegocio from './components/AvisoNegocio'
import MiCuenta from './components/MiCuenta'
import TableroPedidos from './components/pedidos/TableroPedidos'
import Historial from './components/pedidos/Historial'
import Productos from './components/productos/Productos'
import Cafeterias from './components/cafeterias/Cafeterias'
import Vendedores from './components/vendedores/Vendedores'
import Resumen from './components/resumen/Resumen'
import Ventas from './components/resumen/Ventas'
import Solicitudes from './components/admin/Solicitudes'
import Escuelas from './components/admin/Escuelas'
import Monedas from './components/admin/Monedas'
import Publico from './components/publico/Publico'
import Inicio from './components/publico/Inicio'
import Legal from './components/publico/Legal'
import NoEncontrado from './components/publico/NoEncontrado'
import useColaPedidos from './hooks/useColaPedidos'
import * as api from './services/api'
import { EVENTO_RUTA, interceptarEnlaces, migrarRutaConHash, navegar, rutaActual } from './utils/navegacion'
import './App.css'

// Secciones del panel según el rol (la primera es la de inicio: el dueño empieza en su resumen)
const VISTAS_POR_ROL = {
  VENDEDOR: ['pedidos', 'historial', 'productos', 'ventas'],
  JEFE: ['resumen', 'cafeterias', 'vendedores', 'pedidos', 'historial', 'productos', 'ventas'],
  ADMIN_PLATAFORMA: ['negocios', 'escuelas', 'monedas'],
}
// Secciones de todo el negocio (no dependen de la cafetería elegida)
const VISTAS_NEGOCIO = ['resumen', 'cafeterias', 'vendedores']
const ROLES_PERMITIDOS = Object.keys(VISTAS_POR_ROL)

const RUTAS_ACCESO = ['entrar', 'registro', 'recuperar']
const RUTAS_LEGALES = ['terminos', 'privacidad']
const RUTAS_PANEL = [...new Set(Object.values(VISTAS_POR_ROL).flat())]
// Todo lo que existe: lo demás es "página no encontrada"
const RUTAS_CONOCIDAS = ['', 'inicio', ...RUTAS_ACCESO, ...RUTAS_LEGALES, ...RUTAS_PANEL]

const TITULOS = {
  '': 'Cafe Online · Pide en la cafetería de tu escuela sin hacer fila',
  inicio: 'Cafe Online · Pide en la cafetería de tu escuela sin hacer fila',
  entrar: 'Inicia sesión · Cafe Online',
  registro: 'Registra tu cafetería · Cafe Online',
  recuperar: 'Recuperar contraseña · Cafe Online',
  terminos: 'Términos y condiciones · Cafe Online',
  privacidad: 'Aviso de privacidad · Cafe Online',
  pedidos: 'Pedidos',
  historial: 'Historial',
  productos: 'Productos',
  resumen: 'Resumen',
  ventas: 'Ventas',
  cafeterias: 'Cafeterías',
  vendedores: 'Vendedores',
  negocios: 'Negocios',
  escuelas: 'Escuelas',
  monedas: 'Monedas',
}

// Preferencias de este navegador (si no hay almacenamiento, se usan los valores por defecto)
const KEYS = {
  token: 'cafe-panel:token',
  cafeteria: 'cafe-panel:cafeteria',
  tema: 'cafe-panel:tema',
  sonido: 'cafe-panel:sonido',
}

const leer = (clave) => {
  try {
    return localStorage.getItem(clave)
  } catch {
    return null
  }
}

const guardar = (clave, valor) => {
  try {
    if (valor === null) localStorage.removeItem(clave)
    else localStorage.setItem(clave, valor)
  } catch {
    // Sin almacenamiento disponible (modo privado); no pasa nada
  }
}

// La ruta vive en la dirección (/pedidos, /registro…) para que sobreviva a un F5
const irA = (ruta) => navegar(ruta)
const reemplazarRuta = (ruta) => navegar(ruta, { reemplazar: true })

const temaInicial = () => {
  const guardado = leer(KEYS.tema)
  if (guardado === 'light' || guardado === 'dark') return guardado
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function App() {
  // Sesión: 'verificando' (hay token guardado) | 'fuera' | 'dentro'
  const [fase, setFase] = useState(() => (leer(KEYS.token) ? 'verificando' : 'fuera'))
  const [usuario, setUsuario] = useState(null)
  const [aviso, setAviso] = useState(null)

  // Datos del negocio
  const [negocio, setNegocio] = useState(null)
  const [estados, setEstados] = useState([])
  const [cafeteriaId, setCafeteriaId] = useState(null)
  const [errorCarga, setErrorCarga] = useState(null)
  const [reintento, setReintento] = useState(0)

  // Interfaz
  const [ruta, setRuta] = useState(() => {
    migrarRutaConHash()
    return rutaActual()
  })
  const [theme, setTheme] = useState(temaInicial)
  const [sonido, setSonido] = useState(() => leer(KEYS.sonido) !== 'off')
  const [cuentaAbierta, setCuentaAbierta] = useState(false)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [abrirRegistro, setAbrirRegistro] = useState(false)
  const [solicitudesPendientes, setSolicitudesPendientes] = useState(0)

  const esAdmin = usuario?.rol === 'ADMIN_PLATAFORMA'
  const cola = useColaPedidos(fase === 'dentro' && !esAdmin ? cafeteriaId : null, { sonido })

  // Atrás/adelante del navegador, cambios de ruta internos y enlaces a /…
  useEffect(() => {
    const alCambiar = () => setRuta(rutaActual())
    window.addEventListener('popstate', alCambiar)
    window.addEventListener(EVENTO_RUTA, alCambiar)
    document.addEventListener('click', interceptarEnlaces)
    return () => {
      window.removeEventListener('popstate', alCambiar)
      window.removeEventListener(EVENTO_RUTA, alCambiar)
      document.removeEventListener('click', interceptarEnlaces)
    }
  }, [])

  const cerrarSesionLocal = useCallback((mensaje = null) => {
    api.setToken(null)
    guardar(KEYS.token, null)
    setUsuario(null)
    setNegocio(null)
    setEstados([])
    setCafeteriaId(null)
    setCuentaAbierta(false)
    setAviso(mensaje)
    setFase('fuera')
  }, [])

  // Si el backend dice que el token ya no sirve, se regresa al login
  useEffect(() => {
    api.onSesionExpirada(() => {
      cerrarSesionLocal('Tu sesión expiró. Vuelve a iniciar sesión.')
      irA('entrar')
    })
  }, [cerrarSesionLocal])

  const entrar = useCallback((token, cuenta) => {
    if (!ROLES_PERMITIDOS.includes(cuenta.rol)) {
      api.logout()
      api.setToken(null)
      throw new Error('Este panel es para cafeterías y para el equipo de Cafe Online. Los alumnos usan la app móvil.')
    }
    guardar(KEYS.token, token)
    setUsuario(cuenta)
    setAviso(null)
    setFase('dentro')
  }, [])

  // Al abrir la página con un token guardado, se valida con `me`
  useEffect(() => {
    if (fase !== 'verificando') return
    const token = leer(KEYS.token)
    api.setToken(token)
    api
      .getMe()
      .then((cuenta) => entrar(token, cuenta))
      .catch((err) => cerrarSesionLocal(err.code === 'NETWORK' ? err.message : null))
  }, [fase, entrar, cerrarSesionLocal])

  const handleLogin = async (correo, password) => {
    const sesion = await api.login(correo, password)
    api.setToken(sesion.token)
    entrar(sesion.token, sesion.usuario)
  }

  // Registro de un dueño nuevo: el backend devuelve la sesión ya iniciada.
  // Mientras revisan su negocio no hay pedidos, así que empieza por armar su menú.
  const handleRegistro = async (datos) => {
    const { sesion } = await api.registrarMiCafeteria(datos)
    api.setToken(sesion.token)
    irA('productos')
    entrar(sesion.token, sesion.usuario)
  }

  const handleLogout = async () => {
    await api.logout()
    cerrarSesionLocal()
    irA('entrar')
  }

  // Ya dentro: negocio con sus cafeterías y catálogo de estados (el admin no tiene negocio)
  useEffect(() => {
    if (fase !== 'dentro' || !usuario || usuario.rol === 'ADMIN_PLATAFORMA') return undefined
    let cancelado = false
    setErrorCarga(null)

    Promise.all([api.getMiNegocio(), api.getEstadosPedido()])
      .then(([miNegocio, catalogo]) => {
        if (cancelado) return
        setNegocio(miNegocio)
        setEstados(catalogo)
        const cafeterias = miNegocio?.cafeterias ?? []
        if (usuario.rol === 'VENDEDOR') {
          setCafeteriaId(usuario.cafeteriaId)
        } else {
          const guardada = leer(KEYS.cafeteria)
          const inicial = cafeterias.find((c) => c.id === guardada) ?? cafeterias[0]
          setCafeteriaId(inicial?.id ?? null)
          if (!inicial) irA('cafeterias')
        }
      })
      .catch((err) => {
        if (!cancelado) setErrorCarga(err.message)
      })

    return () => {
      cancelado = true
    }
    // Solo cuando cambia la cuenta, no cuando se edita su nombre o su foto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, usuario?.id, usuario?.rol, reintento])

  // Tema claro/oscuro en toda la página
  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme)
    guardar(KEYS.tema, theme)
  }, [theme])

  useEffect(() => {
    guardar(KEYS.sonido, sonido ? 'on' : 'off')
  }, [sonido])

  // Sección del panel: la de la ruta si el rol la tiene, si no la primera de su rol
  const vistas = usuario ? VISTAS_POR_ROL[usuario.rol] ?? [] : []
  const esLegal = RUTAS_LEGALES.includes(ruta)
  const vista = vistas.includes(ruta) ? ruta : vistas[0]

  useEffect(() => {
    if (fase === 'dentro' && vista && !esLegal && ruta !== vista) reemplazarRuta(vista)
  }, [fase, vista, ruta, esLegal])

  // Título de la pestaña; con pedidos nuevos se ven aunque estés en otra pestaña
  useEffect(() => {
    const n = cola.nuevosPendientes
    if (fase !== 'dentro') {
      document.title = !RUTAS_CONOCIDAS.includes(ruta)
        ? 'Página no encontrada · Cafe Online'
        : RUTAS_PANEL.includes(ruta)
          ? TITULOS.entrar
          : TITULOS[ruta] ?? TITULOS.inicio
    } else if (n > 0) {
      document.title = `(${n}) ${n === 1 ? 'Pedido nuevo' : 'Pedidos nuevos'} · Cafe Online`
    } else if (esLegal) {
      document.title = TITULOS[ruta]
    } else {
      document.title = `${TITULOS[vista] ?? 'Panel'} · Cafe Online`
    }
  }, [cola.nuevosPendientes, fase, ruta, vista, esLegal])

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))

  const seleccionarCafeteria = (id, ir = null) => {
    setCafeteriaId(id)
    guardar(KEYS.cafeteria, id)
    if (ir) irA(ir)
  }

  const cerrarMenu = useCallback(() => setMenuAbierto(false), [])

  // Desde el resumen: ir a Cafeterías con el formulario de registro abierto
  const irARegistrarCafeteria = () => {
    setAbrirRegistro(true)
    irA('cafeterias')
  }

  const alRegistrarCafeteria = async (nueva) => {
    const actualizado = await api.getMiNegocio().catch(() => null)
    setNegocio((actual) =>
      actualizado ?? { ...actual, cafeterias: [...(actual?.cafeterias ?? []), nueva] },
    )
    seleccionarCafeteria(nueva.id)
  }

  // ---------------------------------------------------------------
  if (fase === 'verificando') {
    return (
      <div className="pantalla-centro" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>Abriendo el panel…</p>
      </div>
    )
  }

  // Páginas públicas: portada, acceso y legales
  if (fase === 'fuera' || !usuario) {
    if (!RUTAS_CONOCIDAS.includes(ruta)) {
      return (
        <Publico theme={theme} onToggleTheme={toggleTheme}>
          <NoEncontrado />
        </Publico>
      )
    }
    if (esLegal) {
      return (
        <Publico theme={theme} onToggleTheme={toggleTheme}>
          <Legal documento={ruta} />
        </Publico>
      )
    }
    // Una sección del panel guardada en favoritos (/pedidos…) lleva a iniciar sesión
    if (RUTAS_ACCESO.includes(ruta) || RUTAS_PANEL.includes(ruta)) {
      return (
        <Login
          modo={RUTAS_ACCESO.includes(ruta) ? ruta : 'entrar'}
          onLogin={handleLogin}
          onRegistrar={handleRegistro}
          avisoInicial={aviso}
        />
      )
    }
    return (
      <Publico theme={theme} onToggleTheme={toggleTheme}>
        <Inicio />
      </Publico>
    )
  }

  const esJefe = usuario.rol === 'JEFE'
  const cafeterias = negocio?.cafeterias ?? []
  const cafeteria = cafeterias.find((c) => c.id === cafeteriaId) ?? null

  const renderVista = () => {
    if (esLegal) return <Legal documento={ruta} />

    if (esAdmin) {
      if (vista === 'escuelas') return <Escuelas />
      if (vista === 'monedas') return <Monedas />
      return <Solicitudes onPendientes={setSolicitudesPendientes} />
    }

    if (errorCarga) {
      return (
        <div className="empty-state is-error" role="alert">
          <p className="empty-title">No se pudo cargar tu negocio</p>
          <p className="empty-text">{errorCarga}</p>
          <button type="button" className="boton boton-secundario" onClick={() => setReintento((n) => n + 1)}>
            Reintentar
          </button>
        </div>
      )
    }

    if (!negocio && estados.length === 0) {
      return (
        <div className="pantalla-centro pantalla-centro-inline" role="status">
          <span className="spinner" aria-hidden="true" />
          <p>Cargando tu negocio…</p>
        </div>
      )
    }

    if (vista === 'resumen') {
      return (
        <Resumen
          negocio={negocio}
          onAbrirCafeteria={(id) => seleccionarCafeteria(id, 'pedidos')}
          onRegistrarCafeteria={irARegistrarCafeteria}
        />
      )
    }

    if (vista === 'cafeterias') {
      return (
        <Cafeterias
          negocio={negocio}
          cafeteriaId={cafeteriaId}
          onSelectCafeteria={seleccionarCafeteria}
          onRegistrada={alRegistrarCafeteria}
          abrirRegistro={abrirRegistro}
          onRegistroAbierto={() => setAbrirRegistro(false)}
        />
      )
    }

    if (vista === 'vendedores') {
      return <Vendedores cafeterias={cafeterias} cafeteriaId={cafeteriaId} />
    }

    if (!cafeteriaId) {
      return (
        <div className="empty-state">
          <p className="empty-title">{esJefe ? 'Aún no tienes cafeterías' : 'No tienes una cafetería asignada'}</p>
          <p className="empty-text">
            {esJefe
              ? 'Registra tu primera cafetería para empezar a recibir pedidos.'
              : 'Pide al dueño del negocio que te asigne a una cafetería.'}
          </p>
          {esJefe && (
            <button type="button" className="boton boton-primario" onClick={() => irA('cafeterias')}>
              Registrar cafetería
            </button>
          )}
        </div>
      )
    }

    if (vista === 'historial') {
      return <Historial key={cafeteriaId} cafeteriaId={cafeteriaId} estados={estados} usuarioId={usuario.id} />
    }

    if (vista === 'productos') {
      return <Productos key={cafeteriaId} cafeteriaId={cafeteriaId} puedeEditarTiempos={esJefe} />
    }

    if (vista === 'ventas' && cafeteria) {
      return <Ventas key={cafeteriaId} cafeteria={cafeteria} />
    }

    return (
      <TableroPedidos
        cola={cola}
        estados={estados}
        cafeteria={cafeteria}
        usuarioId={usuario.id}
        sonido={sonido}
        onToggleSonido={() => setSonido((s) => !s)}
      />
    )
  }

  return (
    <div className="app-layout">
      <Lateral
        usuario={usuario}
        negocio={negocio}
        vistas={vistas}
        vista={esLegal ? null : vista}
        onCambiarVista={irA}
        cafeterias={cafeterias}
        cafeteriaId={cafeteriaId}
        // Al cambiar de cafetería desde una sección del negocio, se va a sus pedidos
        onSelectCafeteria={(id) => seleccionarCafeteria(id, VISTAS_NEGOCIO.includes(vista) ? 'pedidos' : null)}
        insignias={{ pedidos: cola.nuevosPendientes, negocios: solicitudesPendientes }}
        theme={theme}
        onToggleTheme={toggleTheme}
        onAbrirCuenta={() => setCuentaAbierta(true)}
        onLogout={handleLogout}
        abierta={menuAbierto}
        onAbrir={() => setMenuAbierto(true)}
        onCerrar={cerrarMenu}
      />
      <main className="app-body">
        <div className="app-contenido">
          {esJefe && !esLegal && <AvisoNegocio negocio={negocio} vista={vista} onIr={irA} />}
          {renderVista()}
          <footer className="app-footer">
            <span>© {new Date().getFullYear()} Cafe Online</span>
            <span>
              <a href="/terminos">Términos</a> · <a href="/privacidad">Privacidad</a>
            </span>
          </footer>
        </div>
      </main>
      {cuentaAbierta && (
        <MiCuenta
          usuario={usuario}
          onClose={() => setCuentaAbierta(false)}
          onActualizado={(cambios) => setUsuario((u) => ({ ...u, ...cambios }))}
        />
      )}
    </div>
  )
}

export default App
