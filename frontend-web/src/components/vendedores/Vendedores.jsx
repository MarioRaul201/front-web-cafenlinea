import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import Modal from '../Modal'
import ErrorCampo from '../ErrorCampo'
import CampoPassword from '../CampoPassword'
import CodigoCorreo from '../CodigoCorreo'
import { IconPlus, IconStore, IconUser } from '../Icons'
import { getMisVendedores, registrarVendedor, solicitarCodigoRegistro } from '../../services/api'
import { AYUDA_PASSWORD, codigoValido, estadoCampo, validarCuenta } from '../../utils/validacion'
import { limpiar } from '../../utils/texto'

const ERRORES_CODIGO = ['CODIGO_INVALIDO', 'CODIGO_REQUERIDO']

// El dueño crea la cuenta del vendedor en dos pasos: sus datos y luego el código
// que le llega al vendedor a su correo (el vendedor se lo dice al dueño).
// Los vendedores no pueden registrarse solos.
const FormVendedor = ({ cafeterias, cafeteriaInicial, onClose, onCreado }) => {
  const [paso, setPaso] = useState('datos') // 'datos' | 'codigo'
  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    password: '',
    cafeteriaId: cafeteriaInicial ?? cafeterias[0]?.id ?? '',
  })
  const [codigo, setCodigo] = useState('')
  const [codigoError, setCodigoError] = useState(null)
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const set = (campo) => (event) => {
    const { value } = event.target
    setForm((f) => ({ ...f, [campo]: value }))
    setErrores((e) => (e[campo] ? { ...e, [campo]: undefined } : e))
  }
  const attrs = (campo) => estadoCampo(errores, campo)

  // avisoEnvio: por qué no se pudo mandar el código, si se intentó crear la cuenta sin él
  const alFallar = (err, avisoEnvio = null) => {
    if (err.code === 'CORREO_DUPLICADO') {
      setPaso('datos')
      setErrores((e) => ({ ...e, correo: 'Ya existe una cuenta con este correo.' }))
    } else if (ERRORES_CODIGO.includes(err.code) && avisoEnvio) {
      // El servidor sí pide el código pero el correo no salió: el problema es el envío
      setError(avisoEnvio)
    } else if (ERRORES_CODIGO.includes(err.code)) {
      setCodigoError(err.message)
    } else {
      setError(err.message)
    }
  }

  const crear = async (codigoVerificacion, avisoEnvio = null) => {
    try {
      const nuevo = await registrarVendedor(form.cafeteriaId, {
        nombre: limpiar(form.nombre),
        correo: form.correo.trim(),
        password: form.password,
        ...(codigoVerificacion ? { codigoVerificacion } : {}),
      })
      onCreado(nuevo)
    } catch (err) {
      alFallar(err, avisoEnvio)
      setGuardando(false)
    }
  }

  // Devuelve { estado: 'enviado' | 'sin-correo' | 'error', mensaje }.
  // 'sin-correo': el servidor no pudo mandar el correo; se intenta crear sin código
  // por si el servidor no tiene correos configurados.
  const pedirCodigo = async () => {
    try {
      await solicitarCodigoRegistro(form.correo.trim(), limpiar(form.nombre))
      return { estado: 'enviado' }
    } catch (err) {
      if (err.code === 'SERVICE_UNAVAILABLE') return { estado: 'sin-correo', mensaje: err.message }
      alFallar(err)
      return { estado: 'error' }
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (guardando) return
    setError(null)

    if (paso === 'codigo') {
      if (!codigoValido(codigo)) {
        setCodigoError('Escribe los 6 dígitos del código.')
        return
      }
      setGuardando(true)
      await crear(codigo.trim())
      return
    }

    const encontrados = validarCuenta(form)
    if (!form.cafeteriaId) encontrados.cafeteriaId = 'Elige la cafetería donde va a trabajar.'
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return

    setGuardando(true)
    const resultado = await pedirCodigo()
    if (resultado.estado === 'enviado') {
      setCodigo('')
      setCodigoError(null)
      setPaso('codigo')
      setGuardando(false)
    } else if (resultado.estado === 'sin-correo') {
      await crear(null, resultado.mensaje)
    } else {
      setGuardando(false)
    }
  }

  const cafeteria = cafeterias.find((c) => c.id === form.cafeteriaId)

  return (
    <Modal
      titulo={paso === 'datos' ? 'Agregar vendedor' : 'Confirma el correo del vendedor'}
      subtitulo={paso === 'codigo' ? `${limpiar(form.nombre)} · ${cafeteria?.nombre ?? ''}` : null}
      onClose={onClose}
      pie={
        <>
          <button type="button" className="boton boton-secundario" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="form-vendedor" className="boton boton-primario" disabled={guardando}>
            {guardando ? 'Un momento…' : paso === 'datos' ? 'Continuar' : 'Crear cuenta'}
          </button>
        </>
      }
    >
      <form id="form-vendedor" className="form-grid" onSubmit={handleSubmit} noValidate>
        {paso === 'codigo' ? (
          <div className="campo-ancho">
            <CodigoCorreo
              mensaje={
                <>
                  Le mandamos un código a <strong>{form.correo.trim()}</strong>. Pídele al vendedor que te lo diga
                  para terminar de darlo de alta.
                </>
              }
              codigo={codigo}
              onCodigo={(valor) => {
                setCodigo(valor)
                setCodigoError(null)
              }}
              error={codigoError}
              cargando={guardando}
              onReenviar={async () => {
                setError(null)
                const resultado = await pedirCodigo()
                if (resultado.estado === 'sin-correo') setError(resultado.mensaje)
                return resultado.estado === 'enviado'
              }}
              onEditar={() => setPaso('datos')}
              textoEditar="Corregir sus datos"
            />
          </div>
        ) : (
          <>
            <p className="nota-requeridos campo-ancho">
              Los campos con <span className="requerido" aria-hidden="true" /> son obligatorios. Le mandaremos un
              código a su correo para confirmar que es suyo; al terminar, compártele su contraseña.
            </p>

            <label className="campo campo-ancho">
              <span className="campo-label requerido">Nombre completo</span>
              <input className="input" value={form.nombre} onChange={set('nombre')} placeholder="Ej. Luis Pérez" autoFocus {...attrs('nombre')} />
              <ErrorCampo id="error-nombre" mensaje={errores.nombre} />
            </label>

            <label className="campo campo-ancho">
              <span className="campo-label requerido">Correo del vendedor</span>
              <input
                type="email"
                className="input"
                value={form.correo}
                onChange={set('correo')}
                autoComplete="off"
                placeholder="correo@ejemplo.com"
                {...attrs('correo')}
              />
              <ErrorCampo id="error-correo" mensaje={errores.correo} />
            </label>

            <label className="campo">
              <span className="campo-label requerido">Contraseña</span>
              <CampoPassword
                value={form.password}
                onChange={set('password')}
                autoComplete="new-password"
                placeholder={AYUDA_PASSWORD}
                {...attrs('password')}
              />
              <ErrorCampo id="error-password" mensaje={errores.password} />
            </label>

            <label className="campo">
              <span className="campo-label requerido">Cafetería</span>
              <select className="input" value={form.cafeteriaId} onChange={set('cafeteriaId')} {...attrs('cafeteriaId')}>
                {cafeterias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <ErrorCampo id="error-cafeteriaId" mensaje={errores.cafeteriaId} />
            </label>
          </>
        )}

        {error && (
          <div className="alerta alerta-error campo-ancho" role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}

FormVendedor.propTypes = {
  cafeterias: PropTypes.arrayOf(PropTypes.object).isRequired,
  cafeteriaInicial: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  onCreado: PropTypes.func.isRequired,
}

// Vista del dueño: quién atiende cada una de sus cafeterías
export const Vendedores = ({ cafeterias, cafeteriaId = null }) => {
  const [vendedores, setVendedores] = useState(null)
  const [error, setError] = useState(null)
  const [abierto, setAbierto] = useState(false)
  const [aviso, setAviso] = useState(null)

  const cargar = useCallback(() => {
    setError(null)
    getMisVendedores()
      .then(setVendedores)
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const alCrear = (nuevo) => {
    setAbierto(false)
    setVendedores((lista) => [...(lista ?? []), nuevo])
    setAviso(
      `Cuenta creada para ${nuevo.nombre}. Compártele su correo (${nuevo.correo}) y la contraseña que escribiste para que entre al panel.`,
    )
  }

  // Agrupados por cafetería, en el mismo orden que las cafeterías del negocio
  const grupos = cafeterias
    .map((cafe) => ({ cafe, lista: (vendedores ?? []).filter((v) => v.cafeteriaId === cafe.id) }))
    .filter((g) => g.lista.length > 0)

  return (
    <section className="vista" aria-labelledby="titulo-vendedores">
      <div className="vista-header">
        <div>
          <h1 id="titulo-vendedores" className="vista-titulo">
            Vendedores
          </h1>
          <p className="vista-sub">Las personas que atienden tus cafeterías desde este panel.</p>
        </div>
        <div className="vista-acciones">
          <button
            type="button"
            className="boton boton-primario"
            onClick={() => {
              setAviso(null)
              setAbierto(true)
            }}
            disabled={cafeterias.length === 0}
          >
            <IconPlus size={17} /> Agregar vendedor
          </button>
        </div>
      </div>

      {aviso && (
        <div className="alerta alerta-ok" role="status">
          {aviso}
        </div>
      )}

      {cafeterias.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">Primero registra una cafetería</p>
          <p className="empty-text">Cada vendedor trabaja en una de tus cafeterías.</p>
        </div>
      ) : error ? (
        <div className="empty-state is-error" role="alert">
          <p className="empty-title">No se pudieron cargar los vendedores</p>
          <p className="empty-text">{error}</p>
          <button type="button" className="boton boton-secundario" onClick={cargar}>
            Reintentar
          </button>
        </div>
      ) : vendedores === null ? (
        <div className="pantalla-centro pantalla-centro-inline" role="status">
          <span className="spinner" aria-hidden="true" />
          <p>Cargando vendedores…</p>
        </div>
      ) : grupos.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">Aún no tienes vendedores</p>
          <p className="empty-text">Crea la cuenta de quien atiende tu cafetería para que vea y prepare los pedidos.</p>
        </div>
      ) : (
        grupos.map(({ cafe, lista }) => (
          <div key={cafe.id} className="vendedores-grupo">
            <h2 className="vendedores-cafeteria con-icono">
              <IconStore size={18} /> {cafe.nombre}
              <span className="chip">{lista.length}</span>
            </h2>
            <ul className="grid-cafeterias">
              {lista.map((v) => (
                <li key={v.id} className="cafeteria-card">
                  <div className="cafeteria-card-icono">
                    {v.fotoPerfilUrl ? <img src={v.fotoPerfilUrl} alt={`Foto de ${v.nombre}`} /> : <IconUser size={22} />}
                  </div>
                  <div className="cafeteria-card-info">
                    <strong>{v.nombre}</strong>
                    <span className="texto-muted">{v.correo}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}

      {abierto && (
        <FormVendedor
          cafeterias={cafeterias}
          cafeteriaInicial={cafeteriaId}
          onClose={() => setAbierto(false)}
          onCreado={alCrear}
        />
      )}
    </section>
  )
}

Vendedores.propTypes = {
  cafeterias: PropTypes.arrayOf(PropTypes.object).isRequired,
  cafeteriaId: PropTypes.string,
}

export default Vendedores
