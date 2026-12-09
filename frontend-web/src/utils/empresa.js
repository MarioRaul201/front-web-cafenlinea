// Datos de la empresa que se muestran en la página (los mismos que usa la app de Android)

export const MARCA = 'Cafe Online'

// Contacto de soporte: los mismos de la app (ProfileView.kt)
const WHATSAPP = '526142426011' // código de país (52) + número, sin espacios
export const CONTACTO = {
  correo: 'soporte@cafeenlinea.com',
  whatsapp: '614 242 6011',
  whatsappUrl: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola, necesito ayuda con Cafe Online')}`,
}

export const ETIQUETA_ROL = {
  JEFE: 'Dueño',
  VENDEDOR: 'Vendedor',
  ADMIN_PLATAFORMA: 'Administrador',
}
