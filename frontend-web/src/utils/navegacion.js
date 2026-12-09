// Rutas limpias (/pedidos, /registro, /terminos…) sin recargar la página.
// En Render hace falta la regla Rewrite /* → /index.html para que un F5 en /pedidos funcione.

// Aviso interno de "cambió la ruta" (pushState no dispara popstate)
export const EVENTO_RUTA = 'cafe-online:ruta'

/** Ruta actual sin diagonales: '' (portada), 'pedidos', 'terminos'… */
export const rutaActual = () => decodeURIComponent(window.location.pathname).replace(/^\/+|\/+$/g, '')

/** Va a otra ruta. Con reemplazar no deja la anterior en el historial del navegador. */
export const navegar = (ruta, { reemplazar = false } = {}) => {
  const limpia = String(ruta ?? '').replace(/^\/+|\/+$/g, '')
  const destino = `/${limpia}`
  if (window.location.pathname === destino && !window.location.hash) return
  window.history[reemplazar ? 'replaceState' : 'pushState'](null, '', destino)
  window.dispatchEvent(new Event(EVENTO_RUTA))
}

/** Las direcciones viejas con # (/#pedidos) se pasan a la forma nueva (/pedidos). */
export const migrarRutaConHash = () => {
  const vieja = window.location.hash.replace(/^#\/?/, '')
  if (vieja && /^[a-z-]+$/.test(vieja) && rutaActual() === '') navegar(vieja, { reemplazar: true })
}

/**
 * Los enlaces internos (<a href="/registro">) cambian de ruta sin recargar la página.
 * Se deja pasar lo que el navegador debe abrir solo: otra pestaña, Ctrl/⌘+clic, otro sitio.
 */
export const interceptarEnlaces = (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const enlace = event.target.closest?.('a[href]')
  if (!enlace || enlace.target || enlace.hasAttribute('download')) return
  const href = enlace.getAttribute('href')
  if (!href.startsWith('/') || href.startsWith('//')) return
  event.preventDefault()
  navegar(href)
  window.scrollTo(0, 0)
}

/** Lleva a una sección de la portada (desde otra página, primero vuelve a la portada). */
export const irASeccion = (id) => {
  const desplazar = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  if (rutaActual() !== '' && rutaActual() !== 'inicio') {
    navegar('')
    setTimeout(desplazar, 60)
  } else {
    desplazar()
  }
}
