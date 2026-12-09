// Valor y reglas del campo de escuela (ver components/CampoEscuela.jsx)
import { limpiar, normalizar } from './texto'

// Mismo mínimo que pide el backend para el nombre de una escuela nueva
export const ESCUELA_MIN = 3

/**
 * Valor del campo:
 * - texto: lo que está escrito
 * - escuela: la escuela del catálogo que coincide con lo escrito (o null si es nueva)
 * - ciudad: solo se pide cuando la escuela es nueva
 */
export const escuelaVacia = { texto: '', ciudad: '', escuela: null }

// La escuela del catálogo con ese nombre o clave (sin importar acentos ni mayúsculas)
export const coincidencia = (catalogo, texto) => {
  const buscado = normalizar(texto)
  if (!buscado) return null
  return catalogo.find((e) => normalizar(e.nombre) === buscado || normalizar(e.clave) === buscado) ?? null
}

// Errores del campo: { escuela, ciudad }
export const validarEscuela = ({ texto, ciudad, escuela }) => {
  const errores = {}
  const nombre = limpiar(texto)
  if (!nombre) errores.escuela = 'Escribe el nombre de la escuela.'
  else if (!escuela && nombre.length < ESCUELA_MIN) {
    errores.escuela = `El nombre de la escuela debe tener al menos ${ESCUELA_MIN} letras.`
  }
  if (nombre && !escuela && !limpiar(ciudad)) errores.ciudad = 'Escribe la ciudad de la escuela.'
  return errores
}

// Lo que espera el backend: la escuela por id, o nombre + ciudad para darla de alta
export const datosEscuela = ({ texto, ciudad, escuela }) =>
  escuela ? { escuelaId: escuela.id } : { nombreEscuela: limpiar(texto), ciudadEscuela: limpiar(ciudad) }
