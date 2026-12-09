import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import Modal from '../Modal'
import ErrorCampo from '../ErrorCampo'
import { IconCoin, IconPlus, IconRefresh } from '../Icons'
import { getTodasLasMonedas, registrarMoneda } from '../../services/api'
import { estadoCampo } from '../../utils/validacion'
import { formatPrice } from '../../utils/formato'

const validar = (form, existentes) => {
  const errores = {}
  const codigo = form.codigo.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(codigo)) errores.codigo = 'Escribe 3 letras, ej. USD.'
  else if (existentes.some((m) => m.codigo === codigo)) errores.codigo = 'Esa moneda ya existe.'
  if (!form.nombre.trim()) errores.nombre = 'Escribe el nombre.'
  if (!form.simbolo.trim()) errores.simbolo = 'Escribe el símbolo.'
  const decimales = Number(form.decimales)
  if (!Number.isInteger(decimales) || decimales < 0 || decimales > 4) errores.decimales = 'De 0 a 4.'
  return errores
}

const FormMoneda = ({ existentes, onClose, onCreada }) => {
  const [form, setForm] = useState({ codigo: '', nombre: '', simbolo: '', decimales: 2 })
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const set = (campo) => (e) => {
    const valor = campo === 'codigo' ? e.target.value.toUpperCase().slice(0, 3) : e.target.value
    setForm((f) => ({ ...f, [campo]: valor }))
    setErrores((er) => (er[campo] ? { ...er, [campo]: undefined } : er))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const encontrados = validar(form, existentes)
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return
    setGuardando(true)
    setError(null)
    try {
      onCreada(
        await registrarMoneda({
          codigo: form.codigo.trim().toUpperCase(),
          nombre: form.nombre.trim(),
          simbolo: form.simbolo.trim(),
          decimales: Number(form.decimales),
        }),
      )
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal
      titulo="Agregar moneda"
      onClose={onClose}
      ancho="sm"
      pie={
        <>
          <button type="button" className="boton boton-secundario" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="form-moneda" className="boton boton-primario" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Agregar'}
          </button>
        </>
      }
    >
      <form id="form-moneda" className="form-grid" onSubmit={handleSubmit} noValidate>
        <label className="campo">
          <span className="campo-label requerido">Código (ISO 4217)</span>
          <input className="input" value={form.codigo} onChange={set('codigo')} placeholder="USD" autoFocus {...estadoCampo(errores, 'codigo')} />
          <ErrorCampo id="error-codigo" mensaje={errores.codigo} />
        </label>
        <label className="campo">
          <span className="campo-label requerido">Símbolo</span>
          <input className="input" value={form.simbolo} onChange={set('simbolo')} placeholder="$" maxLength={5} {...estadoCampo(errores, 'simbolo')} />
          <ErrorCampo id="error-simbolo" mensaje={errores.simbolo} />
        </label>
        <label className="campo campo-ancho">
          <span className="campo-label requerido">Nombre</span>
          <input
            className="input"
            value={form.nombre}
            onChange={set('nombre')}
            placeholder="Ej. Dólar estadounidense"
            {...estadoCampo(errores, 'nombre')}
          />
          <ErrorCampo id="error-nombre" mensaje={errores.nombre} />
        </label>
        <label className="campo">
          <span className="campo-label requerido">Decimales</span>
          <input
            className="input"
            type="number"
            min="0"
            max="4"
            step="1"
            value={form.decimales}
            onChange={set('decimales')}
            {...estadoCampo(errores, 'decimales')}
          />
          <ErrorCampo id="error-decimales" mensaje={errores.decimales} />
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

FormMoneda.propTypes = {
  existentes: PropTypes.arrayOf(PropTypes.object).isRequired,
  onClose: PropTypes.func.isRequired,
  onCreada: PropTypes.func.isRequired,
}

// ADMIN_PLATAFORMA: monedas en las que se pueden guardar los precios
export const Monedas = () => {
  const [monedas, setMonedas] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const [aviso, setAviso] = useState(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setMonedas(await getTodasLasMonedas())
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const alCrear = (nueva) => {
    setAbierto(false)
    setMonedas((lista) => [...(lista ?? []), nueva])
    setAviso(`Se agregó ${nueva.nombre} (${nueva.codigo}).`)
  }

  return (
    <section className="vista" aria-labelledby="titulo-monedas">
      <div className="vista-header">
        <div>
          <h1 id="titulo-monedas" className="vista-titulo">
            Monedas
          </h1>
          <p className="vista-sub">Los precios de los productos se guardan en una de estas monedas.</p>
        </div>
        <div className="vista-acciones">
          <button type="button" className="icon-btn" onClick={cargar} aria-label="Actualizar" title="Actualizar" disabled={cargando}>
            <IconRefresh size={18} className={cargando ? 'girando' : ''} />
          </button>
          <button type="button" className="boton boton-primario" onClick={() => setAbierto(true)} disabled={!monedas}>
            <IconPlus size={17} /> Agregar moneda
          </button>
        </div>
      </div>

      {aviso && (
        <div className="alerta alerta-ok" role="status">
          {aviso}
        </div>
      )}

      {error ? (
        <div className="empty-state is-error" role="alert">
          <p className="empty-title">No se pudieron cargar las monedas</p>
          <p className="empty-text">{error}</p>
          <button type="button" className="boton boton-secundario" onClick={cargar}>
            Reintentar
          </button>
        </div>
      ) : monedas === null ? (
        <div className="tarjeta">
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} className="skeleton skeleton-line w-100 skeleton-fila" />
          ))}
        </div>
      ) : (
        <div className="tarjeta tabla-scroll">
          <table className="tabla tabla-amplia">
            <thead>
              <tr>
                <th scope="col">Moneda</th>
                <th scope="col">Código</th>
                <th scope="col">Símbolo</th>
                <th scope="col" className="num">
                  Decimales
                </th>
                <th scope="col">Ejemplo</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {[...monedas]
                .sort((a, b) => a.codigo.localeCompare(b.codigo))
                .map((m) => (
                  <tr key={m.id} className={m.activa ? '' : 'is-inactiva'}>
                    <td>
                      <span className="con-icono celda-principal">
                        <IconCoin size={17} /> {m.nombre}
                      </span>
                    </td>
                    <td>
                      <span className="chip">{m.codigo}</span>
                    </td>
                    <td>{m.simbolo}</td>
                    <td className="num">{m.decimales}</td>
                    <td>{formatPrice(45, m.codigo)}</td>
                    <td>
                      <span className={`estado-badge ${m.activa ? 'estado-listo' : 'estado-entregado'}`}>
                        {m.activa ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {abierto && <FormMoneda existentes={monedas ?? []} onClose={() => setAbierto(false)} onCreada={alCrear} />}
    </section>
  )
}

export default Monedas
