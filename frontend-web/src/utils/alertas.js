import { minutosHasta } from './formato'

// Mismos tiempos que los recordatorios push del servidor (src/domain/avisos.js)
export const ESPERA_ACEPTAR_MIN = 5
// La web no sabe cuánto tarda el pedido: avisa 15 min antes de la hora de recogida
export const AVISO_PROGRAMADO_MIN = 15

/**
 * Aviso para la cocina en la tarjeta del pedido, por si se le olvida:
 * un programado que ya casi hay que entregar o un pedido que nadie ha aceptado.
 * null si el pedido va bien.
 */
export const alertaPedido = (pedido, ahora = Date.now()) => {
  if (pedido.programado && ['PENDIENTE', 'ACEPTADO'].includes(pedido.estado)) {
    const faltan = minutosHasta(pedido.horaRecogida, ahora)
    if (faltan !== null && faltan >= 0 && faltan <= AVISO_PROGRAMADO_MIN) {
      return pedido.estado === 'PENDIENTE'
        ? `Programado sin aceptar: lo recogen en ${faltan} min`
        : `Ya toca prepararlo: lo recogen en ${faltan} min`
    }
  }
  if (pedido.estado === 'PENDIENTE') {
    const esperando = -(minutosHasta(pedido.creadoEn, ahora) ?? 0)
    if (esperando >= ESPERA_ACEPTAR_MIN) return `Sin aceptar desde hace ${esperando} min`
  }
  return null
}
