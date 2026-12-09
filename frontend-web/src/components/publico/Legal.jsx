import { useEffect } from 'react'
import PropTypes from 'prop-types'
import { CONTACTO } from '../../utils/empresa'

// Mismo contenido que la app de Android (strings terms_body y privacy_body), más lo
// que aplica al panel web de las cafeterías.
const DOCUMENTOS = {
  terminos: {
    titulo: 'Términos y condiciones',
    fecha: 'diciembre de 2026',
    secciones: [
      [
        'Uso del servicio',
        'Cafe Online permite a los alumnos consultar el menú de la cafetería de su escuela y hacer pedidos para recogerlos sin hacer fila, y a las cafeterías recibir y administrar esos pedidos. Usar la app o el panel web implica aceptar estos términos.',
      ],
      [
        'Pedidos',
        'Los precios mostrados pueden cambiar sin previo aviso. La disponibilidad de los productos depende del inventario de la cafetería al momento de confirmar el pedido. Para entregar un pedido, la cafetería pide el código de recogida que aparece en la app del alumno.',
      ],
      [
        'Cafeterías',
        'Cada cafetería se registra con una solicitud que revisa el equipo de Cafe Online; solo las aprobadas aparecen en la app. El dueño es responsable de la información de su menú (precios, existencias y tiempos de preparación), de las cuentas que crea para sus vendedores y de atender los pedidos que acepta. Cafe Online puede rechazar una solicitud o dar de baja un negocio indicando el motivo.',
      ],
      [
        'Cuenta de usuario',
        'Eres responsable de mantener la confidencialidad de tu correo y contraseña, así como de toda actividad realizada desde tu cuenta. Al registrarte confirmas tu correo con un código que te enviamos.',
      ],
      [
        'Privacidad',
        'La información que proporcionas se usa únicamente para identificarte y gestionar los pedidos. Consulta el aviso de privacidad para conocer el detalle.',
      ],
      ['Soporte', `Para dudas, quejas o aclaraciones escríbenos a ${CONTACTO.correo} o por WhatsApp al ${CONTACTO.whatsapp}.`],
      [
        'Cambios en estos términos',
        'Estos términos pueden actualizarse periódicamente. Publicaremos los cambios relevantes en esta página con su nueva fecha.',
      ],
    ],
  },
  privacidad: {
    titulo: 'Aviso de privacidad',
    fecha: 'diciembre de 2026',
    secciones: [
      [
        'Responsable',
        'Cafe Online es un proyecto académico. El equipo que lo desarrolla es responsable del uso de los datos personales que se recaban en la app y en el panel web.',
      ],
      [
        'Datos que recabamos',
        [
          'Cuenta: nombre, correo electrónico, escuela y tipo de cuenta (alumno, vendedor, dueño o administrador). Tu contraseña se guarda cifrada: nadie del equipo puede leerla.',
          'Foto de perfil, solo si decides subir una. Se guarda en Cloudinary.',
          'Cafeterías: nombre del negocio y de cada cafetería, escuela y ubicación dentro del campus.',
          'Pedidos: productos, cantidades, totales, notas para la cocina, hora y código de recogida, y cada cambio de estado.',
          'Notificaciones: un identificador del teléfono (token de Firebase Cloud Messaging) para avisar cómo van los pedidos.',
          'Seguridad: cada inicio de sesión, correcto o fallido, con fecha, correo y dirección IP, para detectar accesos indebidos.',
        ],
      ],
      [
        'Para qué los usamos',
        'Para identificarte, para que la cafetería prepare y entregue los pedidos, para avisar cómo van y para hacer reportes de ventas para las cafeterías. Los reportes son totales: no dicen quién compró.',
      ],
      [
        'Con quién se comparten',
        'La cafetería donde se pide ve el nombre del alumno, sus pedidos y sus notas (para llamarlo al entregar), pero no el código de recogida hasta que el alumno se lo muestra. También los procesan los servicios de nube que hacen funcionar la plataforma (servidor y bases de datos, Cloudinary para imágenes y Firebase para notificaciones). No vendemos ni rentamos tus datos.',
      ],
      [
        'Almacenamiento y seguridad',
        'En el panel web, la sesión se guarda en tu navegador hasta que la cierras o vence. Los avisos de los pedidos se borran a los 7 días.',
      ],
      [
        'Tus derechos',
        `Para acceder, corregir, cancelar u oponerte al uso de tus datos (derechos ARCO), escríbenos a ${CONTACTO.correo}.`,
      ],
      ['Cambios a este aviso', 'Si cambia, lo publicaremos aquí con su nueva fecha.'],
    ],
  },
}

// Página de términos o de aviso de privacidad
export const Legal = ({ documento }) => {
  const doc = DOCUMENTOS[documento]

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [documento])

  return (
    <article className="legal" aria-labelledby="titulo-legal">
      <p className="publico-eyebrow">Legal</p>
      <h1 id="titulo-legal" className="legal-titulo">
        {doc.titulo}
      </h1>
      <p className="texto-muted">Última actualización: {doc.fecha}</p>
      <nav className="legal-tabs" aria-label="Documentos legales">
        <a href="/terminos" aria-current={documento === 'terminos' ? 'page' : undefined}>
          Términos y condiciones
        </a>
        <a href="/privacidad" aria-current={documento === 'privacidad' ? 'page' : undefined}>
          Aviso de privacidad
        </a>
      </nav>
      <ol className="legal-secciones">
        {doc.secciones.map(([titulo, texto]) => (
          <li key={titulo}>
            <h2>{titulo}</h2>
            {Array.isArray(texto) ? (
              <ul>
                {texto.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : (
              <p>{texto}</p>
            )}
          </li>
        ))}
      </ol>
    </article>
  )
}

Legal.propTypes = {
  documento: PropTypes.oneOf(['terminos', 'privacidad']).isRequired,
}

export default Legal
