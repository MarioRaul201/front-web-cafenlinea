// Cálculos del Resumen con los pedidos de una cafetería (los ve el vendedor y el dueño).
// Las horas y los días son los de la computadora donde se abre el panel.

export const PERIODOS = [
  { id: 'hoy', label: 'Hoy', anterior: 'ayer' },
  { id: 'ayer', label: 'Ayer', anterior: 'el día anterior' },
  { id: '7d', label: '7 días', anterior: 'los 7 días anteriores' },
  { id: '30d', label: '30 días', anterior: 'los 30 días anteriores' },
]

const MAS_VENDIDOS_MAX = 5

const inicioDelDia = (fecha) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
const sumarDias = (fecha, dias) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias)

/** Rango [inicio, fin) del periodo y del periodo anterior del mismo largo. */
export const rangoDe = (periodo, ahora = new Date()) => {
  const hoy = inicioDelDia(ahora)
  const dias = { hoy: 1, ayer: 1, '7d': 7, '30d': 30 }[periodo] ?? 1
  const fin = periodo === 'ayer' ? hoy : sumarDias(hoy, 1)
  const inicio = sumarDias(fin, -dias)
  return { inicio, fin, dias, anterior: { inicio: sumarDias(inicio, -dias), fin: inicio } }
}

const fechaDe = (iso) => {
  const f = iso ? new Date(iso) : null
  return f && !Number.isNaN(f.getTime()) ? f : null
}

const entre = (fecha, { inicio, fin }) => fecha && fecha >= inicio && fecha < fin

// Fecha en que el pedido llegó a un estado, según su historial
const fechaEstado = (pedido, estado) => {
  const paso = [...(pedido.historial ?? [])].reverse().find((h) => h.estado === estado)
  return fechaDe(paso?.fecha)
}

const promedio = (lista) => (lista.length ? lista.reduce((a, b) => a + b, 0) / lista.length : null)

// La moneda con más pedidos (los montos de monedas distintas no se suman)
const monedaPrincipal = (pedidos) => {
  const conteo = {}
  pedidos.forEach((p) => {
    const m = p.total?.moneda
    if (m) conteo[m] = (conteo[m] ?? 0) + 1
  })
  return Object.entries(conteo).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'MXN'
}

// Cifras básicas de una lista de pedidos de un periodo
const cifras = (pedidos, moneda) => {
  const validos = pedidos.filter((p) => p.estado !== 'CANCELADO')
  const entregados = pedidos.filter((p) => p.estado === 'ENTREGADO')
  const conMoneda = entregados.filter((p) => p.total?.moneda === moneda)
  const ventas = conMoneda.reduce((s, p) => s + (p.total?.monto ?? 0), 0)
  return {
    pedidos: validos.length,
    entregados: entregados.length,
    cancelados: pedidos.length - validos.length,
    ventas,
    ticket: conMoneda.length ? ventas / conMoneda.length : null,
  }
}

/**
 * Resumen de un periodo: cifras, comparación con el periodo anterior, pedidos por
 * hora (un día) o por día (7 o 30 días), lo más vendido y los tiempos promedio.
 */
export const calcularResumen = (todos, periodo, ahora = new Date()) => {
  const rango = rangoDe(periodo, ahora)
  const conFecha = todos.map((p) => ({ p, creado: fechaDe(p.creadoEn) })).filter((x) => x.creado)
  const delPeriodo = conFecha.filter((x) => entre(x.creado, rango))
  const pedidos = delPeriodo.map((x) => x.p)
  const anteriores = conFecha.filter((x) => entre(x.creado, rango.anterior)).map((x) => x.p)

  const moneda = monedaPrincipal(pedidos.length ? pedidos : todos)
  const actual = cifras(pedidos, moneda)
  const previo = cifras(anteriores, moneda)

  // Barras: por hora si es un día, por día si son varios
  const validos = delPeriodo.filter((x) => x.p.estado !== 'CANCELADO')
  let barras
  if (rango.dias === 1) {
    const porHora = {}
    validos.forEach(({ creado }) => {
      const h = creado.getHours()
      porHora[h] = (porHora[h] ?? 0) + 1
    })
    const horas = Object.keys(porHora).map(Number)
    // De la primera a la última hora con pedidos (mínimo de 7 a 20 h, el horario típico)
    const desde = Math.min(7, ...horas)
    const hasta = Math.max(20, ...horas)
    barras = []
    for (let h = desde; h <= hasta; h += 1) barras.push({ clave: h, etiqueta: `${h}:00`, valor: porHora[h] ?? 0 })
  } else {
    const porDia = {}
    validos.forEach(({ creado }) => {
      const k = inicioDelDia(creado).getTime()
      porDia[k] = (porDia[k] ?? 0) + 1
    })
    const fmt = new Intl.DateTimeFormat('es-MX', rango.dias <= 7 ? { weekday: 'short', day: 'numeric' } : { day: 'numeric', month: 'short' })
    barras = Array.from({ length: rango.dias }, (_, i) => {
      const dia = sumarDias(rango.inicio, i)
      return { clave: dia.getTime(), etiqueta: fmt.format(dia), valor: porDia[dia.getTime()] ?? 0 }
    })
  }
  const pico = barras.reduce((max, b) => (b.valor > (max?.valor ?? 0) ? b : max), null)

  // Lo más vendido: piezas de pedidos entregados
  const entregados = pedidos.filter((p) => p.estado === 'ENTREGADO')
  const porProducto = {}
  entregados.forEach((p) =>
    p.items.forEach((item) => {
      const fila = (porProducto[item.nombreProducto] ??= { nombre: item.nombreProducto, unidades: 0, ingresos: 0 })
      fila.unidades += item.cantidad
      if (item.precioUnitario?.moneda === moneda) fila.ingresos += item.cantidad * item.precioUnitario.monto
    }),
  )
  const masVendidos = Object.values(porProducto)
    .sort((a, b) => b.unidades - a.unidades || b.ingresos - a.ingresos)
    .slice(0, MAS_VENDIDOS_MAX)

  // Tiempos: de "en preparación" a "listo", y de que se pidió a que se entregó
  const minutos = (a, b) => (a && b && b >= a ? (b - a) / 60000 : null)
  const preparacion = entregados
    .map((p) => minutos(fechaEstado(p, 'EN_PREPARACION'), fechaEstado(p, 'LISTO')))
    .filter((m) => m !== null)
  const entrega = entregados.map((p) => minutos(fechaDe(p.creadoEn), fechaEstado(p, 'ENTREGADO'))).filter((m) => m !== null)

  return {
    moneda,
    ...actual,
    anterior: previo,
    barras,
    porDia: rango.dias > 1,
    pico: pico && pico.valor > 0 ? pico : null,
    masVendidos,
    preparacionMin: promedio(preparacion),
    entregaMin: promedio(entrega),
    medidos: entrega.length,
  }
}

/** Cambio porcentual contra el periodo anterior; null si no hay con qué comparar. */
export const cambio = (actual, anterior) => {
  if (actual === null || anterior === null || anterior === undefined) return null
  if (anterior === 0) return actual === 0 ? 0 : null
  return ((actual - anterior) / anterior) * 100
}

/** "12 min", "1 h 05 min" o "—" */
export const formatMinutos = (min) => {
  if (min === null || min === undefined) return '—'
  const redondo = Math.round(min)
  if (redondo < 60) return `${redondo} min`
  return `${Math.floor(redondo / 60)} h ${String(redondo % 60).padStart(2, '0')} min`
}
