// Textos del panel para cada estado del catálogo (el nombre oficial viene del backend)
export const ESTADOS_ACTIVOS = ['PENDIENTE', 'ACEPTADO', 'EN_PREPARACION', 'LISTO']

export const COLUMNAS = [
  { clave: 'PENDIENTE', titulo: 'Nuevos', ayuda: 'Por aceptar' },
  { clave: 'ACEPTADO', titulo: 'Aceptados', ayuda: 'Por empezar' },
  { clave: 'EN_PREPARACION', titulo: 'En preparación', ayuda: 'En cocina' },
  { clave: 'LISTO', titulo: 'Listos', ayuda: 'Esperando al cliente' },
]

// Texto del botón que lleva a cada estado
export const ACCIONES = {
  ACEPTADO: 'Aceptar',
  EN_PREPARACION: 'Empezar a preparar',
  LISTO: 'Marcar listo',
  ENTREGADO: 'Entregar',
  CANCELADO: 'Cancelar',
  NO_RECOGIDO: 'No lo recogieron',
}

// Acciones que cierran el pedido sin entregarlo: piden confirmación y un motivo opcional
export const ACCIONES_DE_CIERRE = ['CANCELADO', 'NO_RECOGIDO']

// Motivos rápidos para no escribir en hora pico (el alumno los ve en su aviso)
export const MOTIVOS_RAPIDOS = {
  CANCELADO: ['Se acabó un producto', 'Ya vamos a cerrar', 'Pedido duplicado', 'Lo pidió el alumno'],
  NO_RECOGIDO: ['No pasó a recogerlo', 'Pedido de un día anterior'],
}

const NOMBRES_RESPALDO = {
  PENDIENTE: 'Pendiente',
  ACEPTADO: 'Aceptado',
  EN_PREPARACION: 'En preparación',
  LISTO: 'Listo para recoger',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
  NO_RECOGIDO: 'No recogido',
}

export const nombreEstado = (estados, clave) =>
  estados.find((e) => e.clave === clave)?.nombre ?? NOMBRES_RESPALDO[clave] ?? clave

export const transicionesDe = (estados, clave) =>
  estados.find((e) => e.clave === clave)?.transiciones ?? []

// Clase de color del badge: estado-pendiente, estado-listo…
export const claseEstado = (clave = '') => `estado-${clave.toLowerCase().replace('_', '-')}`

export const totalPiezas = (pedido) => pedido.items.reduce((suma, item) => suma + item.cantidad, 0)

// ¿El pedido se hizo hoy? (los de días anteriores se esconden del tablero)
export const esDeHoy = (pedido, ahora = new Date()) => {
  const fecha = new Date(pedido.creadoEn)
  if (Number.isNaN(fecha.getTime())) return true
  return (
    fecha.getFullYear() === ahora.getFullYear() &&
    fecha.getMonth() === ahora.getMonth() &&
    fecha.getDate() === ahora.getDate()
  )
}
