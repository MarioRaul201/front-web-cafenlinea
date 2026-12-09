// Agrupa los extras y las notas de cada platillo.
//
// El backend guarda los extras como piezas sueltas del pedido (un renglón "Leche vegetal"
// aparte). La app escribe en las notas a qué platillo va cada uno, con este formato
// (ver buildOrderNotes en la app de Android):
//
//   1× Café (+ Leche vegetal, Shot extra): sin azúcar
//   2× Molletes: sin frijol
//   Nota: paso por él a las 10
//
// Con eso se arma la vista de la comanda: cada platillo con sus extras y su nota debajo.
// Si las notas no siguen el formato, se muestran tal cual y los productos van sueltos.

const LINEA = /^(\d+)\s*[×x]\s+(.+?)(?:\s+\(\+\s*(.+?)\))?(?::\s*(.*))?$/

/** Separa las notas en renglones de platillo y notas generales. */
export const leerNotas = (notas = '') => {
  const platillos = []
  const generales = []
  for (const cruda of (notas ?? '').split('\n')) {
    const linea = cruda.trim()
    if (!linea) continue
    const nota = /^nota:\s*(.*)$/i.exec(linea)
    if (nota) {
      if (nota[1].trim()) generales.push(nota[1].trim())
      continue
    }
    const m = LINEA.exec(linea)
    if (!m) {
      generales.push(linea)
      continue
    }
    platillos.push({
      cantidad: Number(m[1]),
      nombre: m[2].trim(),
      extras: m[3] ? m[3].split(',').map((e) => e.trim()).filter(Boolean) : [],
      nota: m[4]?.trim() || null,
    })
  }
  return { platillos, generales }
}

/**
 * Renglones para mostrar el pedido: [{ cantidad, nombre, extras: [], nota }] y las notas
 * generales. Los extras que ya van dentro de un platillo no se repiten como renglón suelto.
 */
export const agruparPedido = (pedido) => {
  const { platillos, generales } = leerNotas(pedido.notas)
  // Piezas de cada producto que todavía no se acomodan en un renglón
  const restantes = new Map()
  for (const item of pedido.items) {
    restantes.set(item.nombreProducto, (restantes.get(item.nombreProducto) ?? 0) + item.cantidad)
  }

  // Renglones de las notas que sí corresponden a un producto del pedido
  const validos = platillos.filter((p) => (restantes.get(p.nombre) ?? 0) >= p.cantidad)
  const sinProducto = platillos.filter((p) => !validos.includes(p))

  // Cada extra de un platillo consume piezas del producto "extra" correspondiente
  for (const p of validos) {
    for (const extra of p.extras) {
      if (restantes.has(extra)) restantes.set(extra, Math.max(0, restantes.get(extra) - p.cantidad))
    }
  }

  const renglones = []
  const vistos = new Set()
  for (const item of pedido.items) {
    const nombre = item.nombreProducto
    if (vistos.has(nombre)) continue
    vistos.add(nombre)
    let disponibles = restantes.get(nombre) ?? 0
    for (const p of validos.filter((x) => x.nombre === nombre)) {
      const cantidad = Math.min(p.cantidad, disponibles)
      if (cantidad <= 0) continue
      renglones.push({ cantidad, nombre, extras: p.extras, nota: p.nota })
      disponibles -= cantidad
    }
    if (disponibles > 0) renglones.push({ cantidad: disponibles, nombre, extras: [], nota: null })
  }

  // Lo que no se pudo acomodar (p. ej. notas cortadas) se queda como nota general
  const otras = sinProducto.map(
    (p) => `${p.cantidad}× ${p.nombre}${p.extras.length ? ` (+ ${p.extras.join(', ')})` : ''}${p.nota ? `: ${p.nota}` : ''}`,
  )
  return { renglones, generales: [...otras, ...generales] }
}
