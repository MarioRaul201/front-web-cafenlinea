// Mismas reglas que usa el backend al crear una cuenta (resolvers/comun.js)
export const PASSWORD_MIN = 6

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
  if (password.length < PASSWORD_MIN) errores.password = `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`
  return errores
}

// Atributos de accesibilidad para un campo que puede tener error (ver ErrorCampo)
export const estadoCampo = (errores, campo) => ({
  'aria-invalid': errores[campo] ? 'true' : undefined,
  'aria-describedby': errores[campo] ? `error-${campo}` : undefined,
})
