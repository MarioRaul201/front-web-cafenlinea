// Ayudas para comparar y limpiar lo que escribe el usuario

// Quita espacios de más: "  Café   Latosos " -> "Café Latosos"
export const limpiar = (texto) => (texto ?? '').trim().replace(/\s+/g, ' ')

// Para comparar sin importar mayúsculas, acentos ni espacios: "Café" y "cafe" son iguales
export const normalizar = (texto) =>
  limpiar(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/**
 * Elementos cuyos campos contienen lo escrito. Primero los que empiezan igual y luego
 * por orden alfabético. Con menos de `minimo` letras no sugiere nada.
 */
export const sugerir = (lista, texto, campos, { minimo = 2, maximo = 6 } = {}) => {
  const buscado = normalizar(texto)
  if (buscado.length < minimo) return []

  return lista
    .map((item) => {
      const valores = campos(item).filter(Boolean).map(normalizar)
      if (valores.some((v) => v.startsWith(buscado))) return { item, rango: 0 }
      if (valores.some((v) => v.includes(buscado))) return { item, rango: 1 }
      return null
    })
    .filter(Boolean)
    .sort((a, b) => a.rango - b.rango || normalizar(campos(a.item)[0]).localeCompare(normalizar(campos(b.item)[0])))
    .slice(0, maximo)
    .map(({ item }) => item)
}
