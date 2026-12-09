// Mismas reglas que usa el backend al crear una cuenta (domain/cuenta.js)
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 72

/** Mensaje de error si la contraseña no sirve; null si está bien. */
export const problemaConPassword = (password) => {
  if (password.length < PASSWORD_MIN) return `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`
  if (password.length > PASSWORD_MAX) return `La contraseña no puede pasar de ${PASSWORD_MAX} caracteres.`
  if (!/\p{L}/u.test(password) || !/\p{N}/u.test(password)) return 'La contraseña debe tener al menos una letra y un número.'
  return null
}

// Texto de ayuda para los campos de contraseña nueva
export const AYUDA_PASSWORD = `Mínimo ${PASSWORD_MIN} caracteres, con letras y números`

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const correoValido = (correo) => {
  const limpio = correo.trim().toLowerCase()
  return limpio.length <= 254 && FORMATO_CORREO.test(limpio)
}

// Revisa nombre, correo y contraseña de una cuenta nueva
export const validarCuenta = ({ nombre, correo, password }) => {
  const errores = {}
  if (!nombre.trim()) errores.nombre = 'Escribe el nombre.'
  if (!correo.trim()) errores.correo = 'Escribe el correo.'
  else if (!correoValido(correo)) errores.correo = 'Escribe un correo válido, por ejemplo nombre@correo.com.'
  const problema = problemaConPassword(password)
  if (problema) errores.password = problema
  return errores
}

// Atributos de accesibilidad para un campo que puede tener error (ver ErrorCampo)
export const estadoCampo = (errores, campo) => ({
  'aria-invalid': errores[campo] ? 'true' : undefined,
  'aria-describedby': errores[campo] ? `error-${campo}` : undefined,
})

// Código que llega por correo (registro y recuperar contraseña): 6 dígitos
export const CODIGO_LARGO = 6
export const codigoValido = (codigo) => /^\d{6}$/.test(codigo.trim())

// Contraseña nueva (recuperar o cambiar): devuelve errores { nueva, confirmar }
export const validarPasswordNueva = (nueva, confirmar) => {
  const errores = {}
  const problema = problemaConPassword(nueva)
  if (problema) errores.nueva = problema
  if (confirmar !== nueva) errores.confirmar = 'Las contraseñas no coinciden.'
  return errores
}
