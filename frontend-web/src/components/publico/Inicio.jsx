import { useEffect, useState } from 'react'
import {
  IconArrowRight,
  IconBell,
  IconBolt,
  IconBox,
  IconChart,
  IconCheck,
  IconClipboard,
  IconClock,
  IconLock,
  IconPhone,
  IconSchool,
  IconStore,
  IconUser,
} from '../Icons'
import { irASeccion } from '../../utils/navegacion'

const PASOS_ALUMNO = [
  {
    Icon: IconPhone,
    titulo: 'Pide desde la app',
    texto: 'Elige tu cafetería, arma tu pedido y ve a qué hora va a estar listo antes de confirmarlo.',
  },
  {
    Icon: IconBell,
    titulo: 'Te avisamos',
    texto: 'Recibes una notificación cuando la cafetería acepta tu pedido, cuando lo prepara y cuando está listo.',
  },
  {
    Icon: IconCheck,
    titulo: 'Recoge sin fila',
    texto: 'Pasa a la caja, muestra tu código de 4 dígitos y llévate tu pedido.',
  },
]

const FUNCIONES = [
  {
    Icon: IconClipboard,
    titulo: 'Pedidos en vivo',
    texto: 'Un tablero con los pedidos nuevos, en preparación y listos, ordenados por hora de recogida y con aviso sonoro.',
  },
  {
    Icon: IconClock,
    titulo: 'Hora de recogida real',
    texto: 'Se calcula con el tiempo de preparación de cada platillo y la fila de la cocina. Lo que ya está listo no espera.',
  },
  {
    Icon: IconBox,
    titulo: 'Menú e inventario',
    texto: 'Agrega platillos con foto, marca lo agotado y repón existencias. El panel te avisa cuando algo está por acabarse.',
  },
  {
    Icon: IconLock,
    titulo: 'Entregas seguras',
    texto: 'Cada pedido se entrega solo con el código que tiene el alumno en su teléfono.',
  },
  {
    Icon: IconUser,
    titulo: 'Tu equipo',
    texto: 'Crea las cuentas de tus vendedores. Cada uno ve solo los pedidos y el menú de su cafetería.',
  },
  {
    Icon: IconChart,
    titulo: 'Ventas y tiempos',
    texto: 'Ventas del día, hora pico, lo más vendido y cuánto tardan tus pedidos, por cafetería y en todo tu negocio.',
  },
]

const PREGUNTAS = [
  [
    '¿Cómo registro mi cafetería?',
    'Toca “Registra tu cafetería”, escribe los datos de tu negocio y tu cuenta, y confirma tu correo con el código que te mandamos. Tu solicitud queda en revisión.',
  ],
  [
    '¿Qué pasa mientras revisan mi solicitud?',
    'Ya puedes entrar al panel, preparar tu menú y dar de alta a tus vendedores. Los alumnos verán tu cafetería en la app en cuanto la aprobemos.',
  ],
  [
    '¿Mis vendedores tienen que registrarse?',
    'No. Tú creas su cuenta desde la sección Vendedores; le llega un código a su correo para confirmarlo y luego le compartes su contraseña.',
  ],
  [
    '¿Dónde piden los alumnos?',
    'En la app Cafe Online para Android. Se registran con su escuela y solo ven las cafeterías aprobadas de su campus.',
  ],
  [
    'Mi escuela no aparece en la lista, ¿qué hago?',
    'Escribe su nombre completo y su ciudad al registrarte. La agregamos al catálogo junto con tu solicitud.',
  ],
  [
    '¿Puedo tener varias cafeterías?',
    'Sí. Un negocio puede tener varias cafeterías, incluso en escuelas distintas, y las administras todas desde el mismo panel.',
  ],
]

// Tarjetas de pedido que se van moviendo en la ilustración de la portada
const PEDIDOS_DEMO = [
  { folio: '#4F2A1', detalle: '2 chilaquiles · 1 café', estado: 'Listo para recoger', clase: 'estado-listo', hora: '10:25' },
  { folio: '#9C0B7', detalle: 'Burrito alambre', estado: 'En preparación', clase: 'estado-en-preparacion', hora: '10:32' },
  { folio: '#1D8E3', detalle: 'Americano con leche', estado: 'Nuevo', clase: 'estado-pendiente', hora: '10:40' },
]

const Ilustracion = () => {
  const [paso, setPaso] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const t = setInterval(() => setPaso((p) => (p + 1) % 3), 2600)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="hero-ilustracion" aria-hidden="true">
      <div className="hero-panel">
        <div className="hero-panel-barra">
          <span />
          <span />
          <span />
          <strong>Pedidos · Cafetería Central</strong>
        </div>
        <ul className="hero-pedidos">
          {PEDIDOS_DEMO.map((p, i) => (
            <li key={p.folio} className={i === paso ? 'is-destacado' : ''}>
              <div>
                <strong>{p.folio}</strong>
                <span>{p.detalle}</span>
              </div>
              <div className="hero-pedido-derecha">
                <span className={`estado-badge ${p.clase}`}>{p.estado}</span>
                <span className="hero-hora">
                  <IconClock size={13} /> {p.hora}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="hero-codigo">
        <span>Código de recogida</span>
        <strong>4821</strong>
        <small>Muéstralo en la caja</small>
      </div>
      <div className="hero-aviso">
        <span className="hero-aviso-icono">
          <IconBolt size={16} />
        </span>
        <div>
          <strong>¡Tu pedido está listo!</strong>
          <span>Pasa a recogerlo a la Cafetería Central</span>
        </div>
      </div>
    </div>
  )
}

// Portada pública de Cafe Online
export const Inicio = () => {
  const [abierta, setAbierta] = useState(0)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <>
      <section className="hero">
        <div className="publico-contenedor hero-grid">
          <div className="hero-texto">
            <p className="publico-eyebrow">Pedidos para cafeterías escolares</p>
            <h1 className="hero-titulo">Pide en la cafetería de tu escuela sin hacer fila</h1>
            <p className="hero-sub">
              Los alumnos piden desde la app y pasan a recoger cuando su pedido está listo. Las cafeterías reciben
              los pedidos ordenados, con su hora de recogida, y administran todo desde este panel.
            </p>
            <div className="hero-acciones">
              <a href="/registro" className="boton boton-primario boton-grande">
                Registra tu cafetería <IconArrowRight size={18} />
              </a>
              <button type="button" className="boton boton-secundario boton-grande" onClick={() => irASeccion('como-funciona')}>
                Cómo funciona
              </button>
            </div>
            <ul className="hero-puntos">
              <li>
                <IconCheck size={16} /> Revisamos cada cafetería antes de publicarla
              </li>
              <li>
                <IconCheck size={16} /> Funciona en computadora y celular
              </li>
            </ul>
          </div>
          <Ilustracion />
        </div>
      </section>

      <section id="como-funciona" className="publico-seccion">
        <div className="publico-contenedor">
          <p className="publico-eyebrow">Para los alumnos</p>
          <h2 className="publico-titulo">Del salón a tu desayuno en tres pasos</h2>
          <ol className="pasos">
            {PASOS_ALUMNO.map(({ Icon, titulo, texto }, i) => (
              <li key={titulo} className="paso">
                <span className="paso-num">{i + 1}</span>
                <span className="paso-icono">
                  <Icon size={22} />
                </span>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="cafeterias" className="publico-seccion publico-seccion-alt">
        <div className="publico-contenedor">
          <p className="publico-eyebrow">Para las cafeterías</p>
          <h2 className="publico-titulo">Todo lo que tu cafetería necesita para atender más rápido</h2>
          <p className="publico-intro">
            Un panel web para el dueño y sus vendedores. Funciona en la computadora de la caja o en el celular.
          </p>
          <ul className="funciones">
            {FUNCIONES.map(({ Icon, titulo, texto }) => (
              <li key={titulo} className="funcion">
                <span className="funcion-icono">
                  <Icon size={22} />
                </span>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="publico-seccion">
        <div className="publico-contenedor">
          <div className="cta">
            <div className="cta-texto">
              <span className="cta-icono">
                <IconStore size={26} />
              </span>
              <div>
                <h2>¿Tienes una cafetería en una escuela?</h2>
                <p>Envía tu solicitud en unos minutos. Mientras la revisamos ya puedes preparar tu menú.</p>
              </div>
            </div>
            <div className="cta-acciones">
              <a href="/registro" className="boton boton-claro boton-grande">
                Registra tu cafetería
              </a>
              <a href="/entrar" className="boton boton-contorno-claro boton-grande">
                Ya tengo cuenta
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="preguntas" className="publico-seccion">
        <div className="publico-contenedor publico-estrecho">
          <p className="publico-eyebrow">Preguntas frecuentes</p>
          <h2 className="publico-titulo">Lo que nos preguntan las cafeterías</h2>
          <div className="faq">
            {PREGUNTAS.map(([pregunta, respuesta], i) => {
              const abiertaAhora = abierta === i
              return (
                <div key={pregunta} className={`faq-item${abiertaAhora ? ' is-abierta' : ''}`}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={abiertaAhora}
                      aria-controls={`faq-${i}`}
                      id={`faq-boton-${i}`}
                      onClick={() => setAbierta(abiertaAhora ? null : i)}
                    >
                      {pregunta}
                      <span className="faq-signo" aria-hidden="true" />
                    </button>
                  </h3>
                  <div id={`faq-${i}`} role="region" aria-labelledby={`faq-boton-${i}`} hidden={!abiertaAhora}>
                    <p>{respuesta}</p>
                  </div>
                </div>
              )
            })}
          </div>
          <p className="faq-mas texto-muted">
            <IconSchool size={16} /> ¿Tienes otra duda? Escríbenos; los datos de contacto están abajo.
          </p>
        </div>
      </section>
    </>
  )
}

export default Inicio
