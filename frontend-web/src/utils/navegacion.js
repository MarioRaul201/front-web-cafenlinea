// Navegación de las páginas públicas (las rutas van en el hash: #inicio, #entrar…)

// Lleva a una sección de la portada (desde otra página, primero vuelve a la portada)
export const irASeccion = (id) => {
  const desplazar = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  if (window.location.hash && window.location.hash !== '#inicio') {
    window.location.hash = 'inicio'
    setTimeout(desplazar, 60)
  } else {
    desplazar()
  }
}
