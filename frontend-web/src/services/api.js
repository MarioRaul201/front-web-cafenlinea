// Cliente GraphQL del backend "Pide y Recoge" (repo Basededatosavanzadas, Apollo Server).
// La URL se lee de VITE_API_URL en el archivo .env (ver .env.example)
const API_URL = import.meta.env.VITE_API_URL ?? 'https://basededatosavanzadas.onrender.com/'

// Token de la sesión actual (JWT + Redis del backend). Lo fija App al iniciar sesión.
let tokenActual = null
// Se llama cuando el backend responde UNAUTHENTICATED (token vencido o revocado)
let alExpirarSesion = () => {}

export const setToken = (token) => {
  tokenActual = token
}

export const onSesionExpirada = (callback) => {
  alExpirarSesion = callback
}

export class ApiError extends Error {
  constructor(message, code = null) {
    super(message)
    this.code = code
  }
}

// Envía una consulta GraphQL y devuelve el campo "data" de la respuesta.
export const graphqlRequest = async (query, variables = {}) => {
  let response
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(tokenActual ? { Authorization: `Bearer ${tokenActual}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    })
  } catch {
    throw new ApiError(
      `No se pudo conectar con el servidor (${API_URL}). Revisa tu conexión o que el backend esté levantado.`,
      'NETWORK',
    )
  }

  let json = null
  try {
    json = await response.json()
  } catch {
    // La respuesta no trae JSON; se reporta abajo con el código HTTP
  }

  // Apollo manda los errores en "errors" (a veces con 200, a veces con 400/401)
  if (json?.errors?.length) {
    const { message, extensions } = json.errors[0]
    const code = extensions?.code ?? null
    if (code === 'UNAUTHENTICATED' && tokenActual) alExpirarSesion()
    throw new ApiError(message, code)
  }

  if (!response.ok || !json) {
    throw new ApiError(`Error ${response.status} al consultar la API`, `HTTP_${response.status}`)
  }

  return json.data
}

// ---------------------------------------------------------------
// Fragmentos
// ---------------------------------------------------------------
const USUARIO = `id nombre correo rol escuelaId negocioId cafeteriaId fotoPerfilUrl escuela { id nombre }`

const CAFETERIA = `id nombre ubicacion activa escuelaId escuela { id nombre ciudad }`

const PEDIDO_BASE = `
  id usuarioId cafeteriaId estado notas
  items { productoId nombreProducto cantidad precioUnitario { monto moneda } }
  total { monto moneda }
  tiempoEstimadoMin horaRecogida posicionEnCola creadoEn
`
// Versión nueva del backend: nombre del cliente y motivo de cada cambio de estado
const PEDIDO = `${PEDIDO_BASE} cliente { nombre } historial { estado fecha usuarioId motivo }`
const PEDIDO_ANTERIOR = `${PEDIDO_BASE} historial { estado fecha usuarioId }`
// Versión con la agenda de cocina: si el alumno eligió la hora de recogida
const PEDIDO_PROGRAMADO = `${PEDIDO} programado`

// ---------------------------------------------------------------
// Compatibilidad con un backend que todavía no tiene los campos nuevos
// ---------------------------------------------------------------
// Si el servidor publicado aún no conoce un campo o argumento nuevo, la consulta se
// repite con la forma anterior y se recuerda, para no volver a intentarlo.
const sinSoporte = new Set()
const noLoConoce = (err) =>
  err.code === 'GRAPHQL_VALIDATION_FAILED' || /Cannot query field|Unknown argument|Unknown type/i.test(err.message)

const conRespaldo = async (clave, nueva, anterior) => {
  if (!sinSoporte.has(clave)) {
    try {
      return await nueva()
    } catch (err) {
      if (!noLoConoce(err)) throw err
      sinSoporte.add(clave)
    }
  }
  return anterior()
}

// Pide los pedidos con todo lo que soporte el backend: programado → cliente y motivo → lo básico
const pedidosConRespaldo = (consulta) =>
  conRespaldo(
    'pedido-v3',
    () => consulta(PEDIDO_PROGRAMADO),
    () => conRespaldo('pedido-v2', () => consulta(PEDIDO), () => consulta(PEDIDO_ANTERIOR)),
  )

/** ¿El backend tiene los campos nuevos de pedidos (cliente y motivo)? Mientras no falle, se asume que sí. */
export const soportaMotivo = () => !sinSoporte.has('pedido-v2')

const PRODUCTO = `
  id nombre descripcion categoria etiqueta imagenUrl
  precio { monto moneda }
  disponible agotado destacado tiempoPreparacionMin sinPreparacion aplicaA extras cafeteriaId
  inventario { stock puntoReorden cantidadReposicion requiereReposicion }
`

// ---------------------------------------------------------------
// Sesión
// ---------------------------------------------------------------
export const login = async (correo, password) => {
  const data = await graphqlRequest(
    `mutation Login($correo: String!, $password: String!) {
      login(correo: $correo, password: $password) {
        token expiraEn
        usuario { ${USUARIO} }
      }
    }`,
    { correo, password },
  )
  return data.login
}

export const logout = async () => {
  try {
    await graphqlRequest(`mutation { logout }`)
  } catch {
    // Si el token ya venció, no hay nada que revocar
  }
}

export const getMe = async () => {
  const data = await graphqlRequest(`query { me { ${USUARIO} } }`)
  return data.me
}

// Negocio de la cuenta (JEFE o VENDEDOR) con todas sus cafeterías
export const getMiNegocio = async () => {
  const data = await graphqlRequest(
    `query { miNegocio { id nombre estado motivoRechazo cafeterias { ${CAFETERIA} } } }`,
  )
  return data.miNegocio
}

// ---------------------------------------------------------------
// Catálogos
// ---------------------------------------------------------------
export const getEstadosPedido = async () => {
  const data = await graphqlRequest(
    `query { estadosPedido { clave nombre orden esInicial esFinal transiciones } }`,
  )
  return data.estadosPedido
}

export const getMonedas = async () => {
  const data = await graphqlRequest(`query { monedas { codigo nombre simbolo activa } }`)
  return data.monedas.filter((m) => m.activa)
}

export const getEscuelas = async () => {
  const data = await graphqlRequest(`query { catalogoEscuelas { id clave nombre ciudad } }`)
  return data.catalogoEscuelas
}

// ---------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------
// Pedidos activos (PENDIENTE, ACEPTADO, EN_PREPARACION, LISTO) por hora de recogida
export const getColaCafeteria = async (cafeteriaId) => {
  const consulta = (campos) =>
    graphqlRequest(`query Cola($cafeteriaId: ID!) { colaCafeteria(cafeteriaId: $cafeteriaId) { ${campos} } }`, {
      cafeteriaId,
    })
  const data = await pedidosConRespaldo(consulta)
  return data.colaCafeteria
}

// Todos los pedidos de la cafetería, los más nuevos primero
export const getPedidosCafeteria = async (cafeteriaId) => {
  const consulta = (campos) =>
    graphqlRequest(
      `query Pedidos($cafeteriaId: ID!) { pedidosPorCafeteria(cafeteriaId: $cafeteriaId) { ${campos} } }`,
      { cafeteriaId },
    )
  const data = await pedidosConRespaldo(consulta)
  return data.pedidosPorCafeteria
}

// motivo (opcional): por qué se cancela o no se recogió; le llega al alumno en el aviso
export const actualizarEstadoPedido = async (pedidoId, nuevoEstado, codigoRecogida = null, motivo = null) => {
  const nueva = (campos) =>
    graphqlRequest(
      `mutation Estado($pedidoId: ID!, $nuevoEstado: String!, $codigoRecogida: String, $motivo: String) {
        actualizarEstadoPedido(
          pedidoId: $pedidoId, nuevoEstado: $nuevoEstado, codigoRecogida: $codigoRecogida, motivo: $motivo
        ) { ${campos} }
      }`,
      { pedidoId, nuevoEstado, codigoRecogida, motivo },
    )
  const anterior = () =>
    graphqlRequest(
      `mutation Estado($pedidoId: ID!, $nuevoEstado: String!, $codigoRecogida: String) {
        actualizarEstadoPedido(pedidoId: $pedidoId, nuevoEstado: $nuevoEstado, codigoRecogida: $codigoRecogida) {
          ${PEDIDO_ANTERIOR}
        }
      }`,
      { pedidoId, nuevoEstado, codigoRecogida },
    )
  const data = await conRespaldo(
    'pedido-v3',
    () => nueva(PEDIDO_PROGRAMADO),
    () => conRespaldo('pedido-v2', () => nueva(PEDIDO), anterior),
  )
  return data.actualizarEstadoPedido
}

// ---------------------------------------------------------------
// Productos
// ---------------------------------------------------------------
export const getProductos = async (cafeteriaId) => {
  const data = await graphqlRequest(
    `query Productos($cafeteriaId: ID!) { productosPorCafeteria(cafeteriaId: $cafeteriaId) { ${PRODUCTO} } }`,
    { cafeteriaId },
  )
  return data.productosPorCafeteria
}

export const cambiarDisponibilidad = async (productoId, disponible) => {
  const data = await graphqlRequest(
    `mutation Disp($productoId: ID!, $disponible: Boolean!) {
      cambiarDisponibilidadProducto(productoId: $productoId, disponible: $disponible) { ${PRODUCTO} }
    }`,
    { productoId, disponible },
  )
  return data.cambiarDisponibilidadProducto
}

export const reponerInventario = async (productoId, cantidad = null) => {
  const data = await graphqlRequest(
    `mutation Reponer($productoId: ID!, $cantidad: Int) {
      reponerInventario(productoId: $productoId, cantidad: $cantidad) { ${PRODUCTO} }
    }`,
    { productoId, cantidad },
  )
  return data.reponerInventario
}

export const actualizarProducto = async (productoId, cambios) => {
  const data = await graphqlRequest(
    `mutation Editar($productoId: ID!, $cambios: ProductoCambiosInput!) {
      actualizarProducto(productoId: $productoId, cambios: $cambios) { ${PRODUCTO} }
    }`,
    { productoId, cambios },
  )
  return data.actualizarProducto
}

export const registrarProducto = async (variables) => {
  const data = await graphqlRequest(
    `mutation Nuevo(
      $nombre: String!, $precio: DineroInput!, $disponible: Boolean, $inventario: InventarioInput!,
      $cafeteriaId: ID!, $descripcion: String, $categoria: String, $imagenUrl: String,
      $destacado: Boolean, $etiqueta: String, $tiempoPreparacionMin: Int,
      $sinPreparacion: Boolean, $aplicaA: [String!], $extras: [ID!]
    ) {
      registrarProducto(
        nombre: $nombre, precio: $precio, disponible: $disponible, inventario: $inventario,
        cafeteriaId: $cafeteriaId, descripcion: $descripcion, categoria: $categoria,
        imagenUrl: $imagenUrl, destacado: $destacado, etiqueta: $etiqueta,
        tiempoPreparacionMin: $tiempoPreparacionMin, sinPreparacion: $sinPreparacion,
        aplicaA: $aplicaA, extras: $extras
      ) { ${PRODUCTO} }
    }`,
    variables,
  )
  return data.registrarProducto
}

// Sube una imagen a Cloudinary con la firma que genera el backend.
// tipo: PRODUCTO (necesita cafeteriaId) o PERFIL (foto de la cuenta)
const subirImagen = async (tipo, cafeteriaId, archivo) => {
  const data = await graphqlRequest(
    `mutation Firma($tipo: TipoRecursoImagen!, $cafeteriaId: ID) {
      solicitarFirmaSubida(tipo: $tipo, cafeteriaId: $cafeteriaId) {
        signature timestamp apiKey cloudName folder uploadPreset
      }
    }`,
    { tipo, cafeteriaId },
  )
  const firma = data.solicitarFirmaSubida

  const form = new FormData()
  form.append('file', archivo)
  form.append('api_key', firma.apiKey)
  form.append('timestamp', String(firma.timestamp))
  form.append('signature', firma.signature)
  form.append('folder', firma.folder)
  form.append('upload_preset', firma.uploadPreset)

  let response
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${firma.cloudName}/image/upload`, {
      method: 'POST',
      body: form,
    })
  } catch {
    throw new ApiError('No se pudo subir la imagen a Cloudinary.', 'NETWORK')
  }
  const json = await response.json().catch(() => null)
  if (!response.ok || !json?.secure_url) {
    throw new ApiError(json?.error?.message ?? 'Cloudinary rechazó la imagen.', 'UPLOAD')
  }
  return json.secure_url
}

export const subirImagenProducto = (cafeteriaId, archivo) => subirImagen('PRODUCTO', cafeteriaId, archivo)
export const subirFotoPerfil = (archivo) => subirImagen('PERFIL', null, archivo)

// ---------------------------------------------------------------
// Cafeterías (JEFE)
// ---------------------------------------------------------------
// La escuela va por id (del catálogo) o por nombre + ciudad (se crea si no existe)
export const registrarCafeteria = async ({ nombre, ubicacion, escuelaId, nombreEscuela, ciudadEscuela }) => {
  const data = await graphqlRequest(
    `mutation NuevaCafeteria(
      $nombre: String!, $ubicacion: String, $escuelaId: ID, $nombreEscuela: String, $ciudadEscuela: String
    ) {
      registrarCafeteria(
        nombre: $nombre, ubicacion: $ubicacion, escuelaId: $escuelaId,
        nombreEscuela: $nombreEscuela, ciudadEscuela: $ciudadEscuela
      ) { ${CAFETERIA} }
    }`,
    { nombre, ubicacion, escuelaId, nombreEscuela, ciudadEscuela },
  )
  return data.registrarCafeteria
}

// ---------------------------------------------------------------
// Registro de dueños y cuentas de vendedores
// ---------------------------------------------------------------
// Público: crea la cuenta del dueño (JEFE), su negocio (en revisión) y su primera cafetería.
// Devuelve la sesión ya iniciada.
export const registrarMiCafeteria = async (input) => {
  const data = await graphqlRequest(
    `mutation RegistroDueno($input: RegistroCafeteriaInput!) {
      registrarMiCafeteria(input: $input) {
        negocio { id }
        sesion { token expiraEn usuario { ${USUARIO} } }
      }
    }`,
    { input },
  )
  return data.registrarMiCafeteria
}

// JEFE: vendedores de todas sus cafeterías
export const getMisVendedores = async () => {
  const data = await graphqlRequest(`query { misVendedores { ${USUARIO} } }`)
  return data.misVendedores
}

// JEFE: crea la cuenta de un vendedor en una de sus cafeterías
export const registrarVendedor = async (cafeteriaId, cuenta) => {
  const data = await graphqlRequest(
    `mutation NuevoVendedor($cafeteriaId: ID!, $cuenta: CuentaInput!) {
      registrarVendedor(cafeteriaId: $cafeteriaId, cuenta: $cuenta) { ${USUARIO} }
    }`,
    { cafeteriaId, cuenta },
  )
  return data.registrarVendedor
}

// ---------------------------------------------------------------
// Confirmar correo y recuperar contraseña (públicos)
// ---------------------------------------------------------------
// Manda al correo un código de 6 dígitos para confirmar que es de quien se registra
export const solicitarCodigoRegistro = async (correo, nombre = null) => {
  await graphqlRequest(
    `mutation Codigo($correo: String!, $nombre: String) { solicitarCodigoRegistro(correo: $correo, nombre: $nombre) }`,
    { correo, nombre },
  )
}

export const solicitarRecuperacionPassword = async (correo) => {
  await graphqlRequest(`mutation Recuperar($correo: String!) { solicitarRecuperacionPassword(correo: $correo) }`, {
    correo,
  })
}

export const restablecerPassword = async (correo, codigo, nuevaPassword) => {
  await graphqlRequest(
    `mutation Restablecer($correo: String!, $codigo: String!, $nuevaPassword: String!) {
      restablecerPassword(correo: $correo, codigo: $codigo, nuevaPassword: $nuevaPassword)
    }`,
    { correo, codigo, nuevaPassword },
  )
}

// ---------------------------------------------------------------
// Mi cuenta
// ---------------------------------------------------------------
// Cambia la contraseña; las otras sesiones se cierran, la actual sigue
export const cambiarPassword = async (actual, nueva) => {
  await graphqlRequest(`mutation Cambiar($actual: String!, $nueva: String!) { cambiarPassword(actual: $actual, nueva: $nueva) }`, {
    actual,
    nueva,
  })
}

export const actualizarMiNombre = async (nombre) => {
  const data = await graphqlRequest(`mutation Nombre($nombre: String!) { actualizarMiNombre(nombre: $nombre) { ${USUARIO} } }`, {
    nombre,
  })
  return data.actualizarMiNombre
}

export const actualizarFotoPerfil = async (fotoUrl) => {
  const data = await graphqlRequest(
    `mutation Foto($fotoUrl: String!) { actualizarFotoPerfil(fotoUrl: $fotoUrl) { ${USUARIO} } }`,
    { fotoUrl },
  )
  return data.actualizarFotoPerfil
}

// ---------------------------------------------------------------
// Reportes (JEFE)
// ---------------------------------------------------------------
// Histórico por cafetería del negocio de la sesión
export const getResumenNegocio = async () => {
  const consulta = (extra) =>
    graphqlRequest(
      `query { resumenNegocio { cafeteriaId nombreCafeteria pedidos entregados cancelados ${extra}
        ingresos { monto moneda } ticketPromedio { monto moneda } } }`,
    )
  // noRecogidos es nuevo en el backend; sin él se cuenta como 0
  const data = await conRespaldo('resumen-v2', () => consulta('noRecogidos'), () => consulta(''))
  return data.resumenNegocio.map((r) => ({ noRecogidos: 0, ...r }))
}

// ---------------------------------------------------------------
// Plataforma (ADMIN_PLATAFORMA)
// ---------------------------------------------------------------
const NEGOCIO_ADMIN = `
  id nombre estado motivoRechazo creadoEn activo
  dueno { id nombre correo }
  cafeterias { id nombre ubicacion activa escuela { id nombre ciudad } }
`

export const getNegociosPorEstado = async (estado) => {
  const data = await graphqlRequest(
    `query Negocios($estado: EstadoNegocio!) { negociosPorEstado(estado: $estado) { ${NEGOCIO_ADMIN} } }`,
    { estado },
  )
  return data.negociosPorEstado
}

export const aprobarNegocio = async (negocioId) => {
  const data = await graphqlRequest(
    `mutation Aprobar($negocioId: ID!) { aprobarNegocio(negocioId: $negocioId) { ${NEGOCIO_ADMIN} } }`,
    { negocioId },
  )
  return data.aprobarNegocio
}

// También sirve para dar de baja un negocio aprobado: sus cafeterías se ocultan
export const rechazarNegocio = async (negocioId, motivo) => {
  const data = await graphqlRequest(
    `mutation Rechazar($negocioId: ID!, $motivo: String!) { rechazarNegocio(negocioId: $negocioId, motivo: $motivo) { ${NEGOCIO_ADMIN} } }`,
    { negocioId, motivo },
  )
  return data.rechazarNegocio
}

export const getEscuelasPlataforma = async () => {
  const data = await graphqlRequest(`query { escuelasPlataforma { id clave nombre ciudad activa cafeterias { id } } }`)
  return data.escuelasPlataforma
}

export const cambiarEstadoEscuela = async (escuelaId, activa) => {
  const data = await graphqlRequest(
    `mutation EstadoEscuela($escuelaId: ID!, $activa: Boolean!) {
      cambiarEstadoEscuela(escuelaId: $escuelaId, activa: $activa) { id clave nombre ciudad activa cafeterias { id } }
    }`,
    { escuelaId, activa },
  )
  return data.cambiarEstadoEscuela
}

// Todas las monedas, también las inactivas
export const getTodasLasMonedas = async () => {
  const data = await graphqlRequest(`query { monedas { id codigo nombre simbolo decimales activa } }`)
  return data.monedas
}

export const registrarMoneda = async ({ codigo, nombre, simbolo, decimales }) => {
  const data = await graphqlRequest(
    `mutation Moneda($codigo: String!, $nombre: String!, $simbolo: String!, $decimales: Int) {
      registrarMoneda(codigo: $codigo, nombre: $nombre, simbolo: $simbolo, decimales: $decimales) {
        id codigo nombre simbolo decimales activa
      }
    }`,
    { codigo, nombre, simbolo, decimales },
  )
  return data.registrarMoneda
}

// Promedio de minutos de preparación (aceptado → listo) y total (pedido → entregado)
export const getTiemposCafeteria = async (cafeteriaId) => {
  const data = await graphqlRequest(
    `query Tiempos($cafeteriaId: ID!) {
      tiemposCafeteria(cafeteriaId: $cafeteriaId) { pedidosMedidos promedioPreparacionMin promedioTotalMin }
    }`,
    { cafeteriaId },
  )
  return data.tiemposCafeteria
}
