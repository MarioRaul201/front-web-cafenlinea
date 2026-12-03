import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import Modal from '../Modal'
import ErrorCampo from '../ErrorCampo'
import { IconPlus, IconStore, IconUser } from '../Icons'
import { getMisVendedores, registrarVendedor } from '../../services/api'
import { PASSWORD_MIN, estadoCampo, validarCuenta } from '../../utils/validacion'

// El dueño crea la cuenta del vendedor y le pasa su correo y contraseña.
// Los vendedores no pueden registrarse solos.
const FormVendedor = ({ cafeterias, cafeteriaInicial, onClose, onCreado }) => {
  const [form, setForm] = useState({
    nombre: '',
    correo: '',
    password: '',
    cafeteriaId: cafeteriaInicial ?? cafeterias[0]?.id ?? '',
  })
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const set = (campo) => (event) => {
    const { value } = event.target
    setForm((f) => ({ ...f, [campo]: value }))
    setErrores((e) => (e[campo] ? { ...e, [campo]: undefined } : e))
  }
  const attrs = (campo) => estadoCampo(errores, campo)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const encontrados = validarCuenta(form)
    if (!form.cafeteriaId) encontrados.cafeteriaId = 'Elige la cafetería donde va a trabajar.'
    setErrores(encontrados)
    setError(null)
    if (Object.keys(encontrados).length > 0) return

    setGuardando(true)
    try {
      const nuevo = await registrarVendedor(form.cafeteriaId, {
        nombre: form.nombre.trim(),
        correo: form.correo.trim(),
        password: form.password,
      })
      onCreado(nuevo)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal
      titulo="Agregar vendedor"
      onClose={onClose}
      pie={
        <>
          <button type="button" className="boton boton-secundario" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="form-vendedor" className="boton boton-primario" disabled={guardando}>
            {guardando ? 'Creando…' : 'Crear cuenta'}
          </button>
        </>
      }
    >
      <form id="form-vendedor" className="form-grid" onSubmit={handleSubmit} noValidate>
        <p className="nota-requeridos campo-ancho">
          Los campos con <span className="requerido" aria-hidden="true" /> son obligatorios. Al terminar,
          comparte con el vendedor su correo y contraseña para que entre al panel.
        </p>

        <label className="campo campo-ancho">
          <span className="campo-label requerido">Nombre completo</span>
          <input className="input" value={form.nombre} onChange={set('nombre')} placeholder="Ej. Luis Pérez" autoFocus {...attrs('nombre')} />
          <ErrorCampo id="error-nombre" mensaje={errores.nombre} />
        </label>

        <label className="campo campo-ancho">
          <span className="campo-label requerido">Correo</span>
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
          <input
            type="password"
            className="input"
            value={form.password}
            onChange={set('password')}
            autoComplete="new-password"
            placeholder={`Mínimo ${PASSWORD_MIN} caracteres`}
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
