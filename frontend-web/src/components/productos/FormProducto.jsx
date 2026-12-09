import { useState } from 'react'
import PropTypes from 'prop-types'
import Modal from '../Modal'
import { IconImage } from '../Icons'
import ErrorCampo from '../ErrorCampo'
import { estadoCampo as atributosCampo } from '../../utils/validacion'
import { normalizar } from '../../utils/texto'
import { actualizarProducto, registrarProducto, subirImagenProducto } from '../../services/api'

const vacio = {
  nombre: '',
  descripcion: '',
  categoria: '',
  etiqueta: '',
  monto: '',
  moneda: 'MXN',
  tiempoPreparacionMin: 5,
  sinPreparacion: false,
  aplicaA: [],
  extras: [],
  destacado: false,
  disponible: true,
  imagenUrl: '',
  stock: 20,
  puntoReorden: 5,
  cantidadReposicion: 20,
}

// Los extras (leche de almendra, tocino…) son productos de la categoría "Extras"
const esCategoriaExtras = (categoria) => normalizar(categoria) === 'extras'
// Un extra no se ofrece en estas categorías
const NO_ADMITEN_EXTRAS = ['extras', 'combos']

const mismaLista = (a, b) => [...a].sort().join('|') === [...b].sort().join('|')

// Revisa los campos obligatorios y devuelve un mensaje por campo con error
const validar = (form, esNuevo, validarTiempo) => {
  const errores = {}
  const entero = (v) => Number.isInteger(Number(v)) && String(v).trim() !== ''
  if (!form.nombre.trim()) errores.nombre = 'Escribe el nombre del producto.'
  if (!(Number(form.monto) > 0)) errores.monto = 'El precio debe ser mayor a 0.'
  const tiempo = Number(form.tiempoPreparacionMin)
  if (validarTiempo && (!entero(form.tiempoPreparacionMin) || tiempo < 1 || tiempo > 120)) {
    errores.tiempoPreparacionMin = 'Debe ser de 1 a 120 minutos.'
  }
  if (esNuevo) {
    if (!entero(form.stock) || Number(form.stock) < 0) errores.stock = 'Escribe un número entero, 0 o más.'
    if (!entero(form.puntoReorden) || Number(form.puntoReorden) < 0) errores.puntoReorden = 'Escribe un número entero, 0 o más.'
    if (!entero(form.cantidadReposicion) || Number(form.cantidadReposicion) < 1) {
      errores.cantidadReposicion = 'Escribe un número entero, 1 o más.'
    }
  }
  return errores
}

const desdeProducto = (p) => ({
  nombre: p.nombre,
  descripcion: p.descripcion ?? '',
  categoria: p.categoria ?? '',
  etiqueta: p.etiqueta ?? '',
  monto: String(p.precio.monto),
  moneda: p.precio.moneda,
  tiempoPreparacionMin: p.tiempoPreparacionMin,
  sinPreparacion: p.sinPreparacion ?? false,
  aplicaA: p.aplicaA ?? [],
  extras: p.extras ?? [],
  destacado: p.destacado,
  disponible: p.disponible,
  imagenUrl: p.imagenUrl ?? '',
  stock: p.inventario.stock,
  puntoReorden: p.inventario.puntoReorden,
  cantidadReposicion: p.inventario.cantidadReposicion,
})

// Alta o edición de un platillo (vendedor o dueño). Al editar se mandan solo los campos
// que cambiaron. Los tiempos de preparación solo los cambia el dueño.
export const FormProducto = ({
  producto = null,
  cafeteriaId,
  categorias = [],
  productos = [],
  monedas = [],
  puedeEditarTiempos = false,
  onClose,
  onGuardado,
}) => {
  const esNuevo = producto === null
  const [form, setForm] = useState(() => (esNuevo ? vacio : desdeProducto(producto)))
  const [guardando, setGuardando] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState(null)
  const [errores, setErrores] = useState({})

  const set = (campo) => (event) => {
    const { type, checked, value } = event.target
    setForm((f) => ({ ...f, [campo]: type === 'checkbox' ? checked : value }))
    // Al corregir un campo se quita su mensaje de error
    setErrores((e) => (e[campo] ? { ...e, [campo]: undefined } : e))
  }

  const estadoCampo = (campo) => atributosCampo(errores, campo)

  const esExtra = esCategoriaExtras(form.categoria)
  // Categorías donde puede ofrecerse un extra
  const categoriasParaExtras = categorias.filter((c) => !NO_ADMITEN_EXTRAS.includes(normalizar(c)))
  // Extras de esta cafetería que se le pueden agregar a un producto normal
  const extrasDisponibles = productos.filter((p) => esCategoriaExtras(p.categoria) && p.id !== producto?.id)

  const alternar = (campo, valor) =>
    setForm((f) => ({
      ...f,
      [campo]: f[campo].includes(valor) ? f[campo].filter((v) => v !== valor) : [...f[campo], valor],
    }))

  const alElegirImagen = async (event) => {
    const archivo = event.target.files?.[0]
    event.target.value = ''
    if (!archivo) return
    if (!archivo.type.startsWith('image/')) {
      setError('El archivo debe ser una imagen.')
      return
    }
    setSubiendo(true)
    setError(null)
    try {
      const url = await subirImagenProducto(cafeteriaId, archivo)
      setForm((f) => ({ ...f, imagenUrl: url }))
    } catch (err) {
      setError(err.message)
    } finally {
      setSubiendo(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const monto = Number(form.monto)
    const tiempo = Number(form.tiempoPreparacionMin)
    const encontrados = validar(form, esNuevo, puedeEditarTiempos && !form.sinPreparacion)
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) {
      setError(null)
      return
    }

    setGuardando(true)
    setError(null)
    try {
      let guardado
      if (esNuevo) {
        guardado = await registrarProducto({
          cafeteriaId,
          nombre: form.nombre.trim(),
          descripcion: form.descripcion.trim(),
          categoria: form.categoria.trim() || 'General',
          etiqueta: form.etiqueta.trim(),
          precio: { monto, moneda: form.moneda },
          // El vendedor no manda tiempos: se usa el de por defecto del servidor
          ...(puedeEditarTiempos ? { tiempoPreparacionMin: tiempo, sinPreparacion: form.sinPreparacion } : {}),
          ...(esExtra ? { aplicaA: form.aplicaA } : { extras: form.extras }),
          destacado: form.destacado,
          disponible: form.disponible,
          imagenUrl: form.imagenUrl || null,
          inventario: {
            stock: Number(form.stock),
            puntoReorden: Number(form.puntoReorden),
            cantidadReposicion: Number(form.cantidadReposicion),
          },
        })
      } else {
        const original = desdeProducto(producto)
        const cambios = {}
        for (const campo of ['nombre', 'descripcion', 'categoria', 'etiqueta', 'imagenUrl']) {
          if (form[campo].trim() !== original[campo]) cambios[campo] = form[campo].trim()
        }
        for (const campo of ['destacado', 'disponible']) {
          if (form[campo] !== original[campo]) cambios[campo] = form[campo]
        }
        if (puedeEditarTiempos) {
          if (form.sinPreparacion !== original.sinPreparacion) cambios.sinPreparacion = form.sinPreparacion
          if (!form.sinPreparacion && tiempo !== original.tiempoPreparacionMin) cambios.tiempoPreparacionMin = tiempo
        }
        if (esExtra && !mismaLista(form.aplicaA, original.aplicaA)) cambios.aplicaA = form.aplicaA
        if (!esExtra && !mismaLista(form.extras, original.extras)) cambios.extras = form.extras
        if (monto !== Number(original.monto) || form.moneda !== original.moneda) {
          cambios.precio = { monto, moneda: form.moneda }
        }
        if (Object.keys(cambios).length === 0) {
          onClose()
          return
        }
        guardado = await actualizarProducto(producto.id, cambios)
      }
      onGuardado(guardado, esNuevo)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  const listaMonedas = monedas.length > 0 ? monedas : [{ codigo: form.moneda, nombre: form.moneda }]

  return (
    <Modal
      titulo={esNuevo ? 'Nuevo producto' : `Editar ${producto.nombre}`}
      onClose={onClose}
      ancho="lg"
      pie={
        <>
          <button type="button" className="boton boton-secundario" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="form-producto" className="boton boton-primario" disabled={guardando || subiendo}>
            {guardando ? 'Guardando…' : esNuevo ? 'Crear producto' : 'Guardar cambios'}
          </button>
        </>
      }
    >
      <form id="form-producto" className="form-producto" onSubmit={handleSubmit} noValidate>
        <p className="nota-requeridos">
          Los campos con <span className="requerido" aria-hidden="true" /> son obligatorios.
        </p>
        <div className="form-imagen">
          <div className="imagen-preview">
            {form.imagenUrl ? <img src={form.imagenUrl} alt="" /> : <IconImage size={36} />}
          </div>
          <div className="form-imagen-acciones">
            <label className={`boton boton-secundario${subiendo ? ' is-disabled' : ''}`}>
              {subiendo ? 'Subiendo…' : form.imagenUrl ? 'Cambiar imagen' : 'Subir imagen'}
              <input type="file" accept="image/*" onChange={alElegirImagen} disabled={subiendo} hidden />
            </label>
            {form.imagenUrl && (
              <button type="button" className="boton boton-texto" onClick={() => setForm((f) => ({ ...f, imagenUrl: '' }))}>
                Quitar
              </button>
            )}
            <small className="texto-muted">Se guarda en Cloudinary.</small>
          </div>
        </div>

        <div className="form-grid">
          <label className="campo campo-ancho">
            <span className="campo-label requerido">Nombre</span>
            <input
              className="input"
              value={form.nombre}
              onChange={set('nombre')}
              required
              maxLength={80}
              placeholder="Ej. Capuchino grande"
              {...estadoCampo('nombre')}
            />
            <ErrorCampo id="error-nombre" mensaje={errores.nombre} />
          </label>

          <label className="campo campo-ancho">
            <span className="campo-label">Descripción</span>
            <textarea className="input" rows={2} value={form.descripcion} onChange={set('descripcion')} maxLength={300} />
          </label>

          <label className="campo">
            <span className="campo-label">Categoría</span>
            <input className="input" value={form.categoria} onChange={set('categoria')} list="lista-categorias" placeholder="Ej. Bebidas" />
            <span className="campo-sub">Usa “Extras” para complementos como leche de almendra o tocino.</span>
            <datalist id="lista-categorias">
              {categorias.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>

          <label className="campo">
            <span className="campo-label">Etiqueta</span>
            <input className="input" value={form.etiqueta} onChange={set('etiqueta')} placeholder="Ej. Nuevo, Vegano" maxLength={30} />
          </label>

          <div className="campo">
            <span className="campo-label requerido">Precio</span>
            <div className="input-grupo">
              <input
                className="input"
                type="number"
                min="0"
                step="0.01"
                value={form.monto}
                onChange={set('monto')}
                required
                aria-label="Monto"
                placeholder="0.00"
                {...estadoCampo('monto')}
              />
              <select className="input" value={form.moneda} onChange={set('moneda')} aria-label="Moneda">
                {listaMonedas.map((m) => (
                  <option key={m.codigo} value={m.codigo}>
                    {m.codigo}
                  </option>
                ))}
              </select>
            </div>
            <ErrorCampo id="error-monto" mensaje={errores.monto} />
          </div>

          <label className="campo">
            <span className="campo-label requerido">Preparación (min)</span>
            <input
              className="input"
              type="number"
              min="1"
              max="120"
              step="1"
              value={form.sinPreparacion ? 0 : form.tiempoPreparacionMin}
              onChange={set('tiempoPreparacionMin')}
              disabled={!puedeEditarTiempos || form.sinPreparacion}
              required
              aria-describedby="ayuda-tiempo"
              {...estadoCampo('tiempoPreparacionMin')}
            />
            <ErrorCampo id="error-tiempoPreparacionMin" mensaje={errores.tiempoPreparacionMin} />
            {!errores.tiempoPreparacionMin && (
              <span id="ayuda-tiempo" className="campo-sub">
                {!puedeEditarTiempos
                  ? 'Solo el dueño cambia los tiempos de preparación.'
                  : form.sinPreparacion
                    ? 'No suma tiempo al pedido.'
                    : 'Se usa para calcular la hora de recogida.'}
              </span>
            )}
          </label>

          <label className="check campo-ancho">
            <input
              type="checkbox"
              checked={form.sinPreparacion}
              onChange={set('sinPreparacion')}
              disabled={!puedeEditarTiempos}
            />
            <span>
              <strong>Ya está listo para entregar</strong>
              <small>Aguas, refrescos, papitas… No suma tiempo ni espera la fila de la cocina.</small>
            </span>
          </label>

          {esExtra ? (
            <fieldset className="campo-ancho form-opciones">
              <legend className="campo-label">¿En qué productos se ofrece?</legend>
              <p className="campo-sub">
                {categoriasParaExtras.length === 0
                  ? 'Todavía no hay otras categorías: este extra se ofrecerá en todo el menú.'
                  : 'Elige las categorías. Si no eliges ninguna, se ofrece en todo el menú.'}
              </p>
              <div className="opciones">
                {categoriasParaExtras.map((c) => (
                  <label key={c} className={`opcion${form.aplicaA.includes(c) ? ' is-activa' : ''}`}>
                    <input type="checkbox" checked={form.aplicaA.includes(c)} onChange={() => alternar('aplicaA', c)} />
                    {c}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            extrasDisponibles.length > 0 && (
              <fieldset className="campo-ancho form-opciones">
                <legend className="campo-label">Extras que se le pueden agregar</legend>
                <p className="campo-sub">
                  Si no eliges ninguno, se ofrecen los extras que aplican a su categoría.
                </p>
                <div className="opciones">
                  {extrasDisponibles.map((x) => (
                    <label key={x.id} className={`opcion${form.extras.includes(x.id) ? ' is-activa' : ''}`}>
                      <input type="checkbox" checked={form.extras.includes(x.id)} onChange={() => alternar('extras', x.id)} />
                      {x.nombre}
                    </label>
                  ))}
                </div>
              </fieldset>
            )
          )}

          {esNuevo && (
            <fieldset className="campo-ancho form-inventario">
              <legend className="campo-label">Inventario inicial</legend>
              <label className="campo">
                <span className="campo-sub requerido">Existencias</span>
                <input className="input" type="number" min="0" step="1" value={form.stock} onChange={set('stock')} required {...estadoCampo('stock')} />
                <ErrorCampo id="error-stock" mensaje={errores.stock} />
              </label>
              <label className="campo">
                <span className="campo-sub requerido">Avisar al llegar a</span>
                <input className="input" type="number" min="0" step="1" value={form.puntoReorden} onChange={set('puntoReorden')} required {...estadoCampo('puntoReorden')} />
                <ErrorCampo id="error-puntoReorden" mensaje={errores.puntoReorden} />
              </label>
              <label className="campo">
                <span className="campo-sub requerido">Reponer de a</span>
                <input className="input" type="number" min="1" step="1" value={form.cantidadReposicion} onChange={set('cantidadReposicion')} required {...estadoCampo('cantidadReposicion')} />
                <ErrorCampo id="error-cantidadReposicion" mensaje={errores.cantidadReposicion} />
              </label>
            </fieldset>
          )}

          <label className="check campo-ancho">
            <input type="checkbox" checked={form.disponible} onChange={set('disponible')} />
            <span>
              <strong>Disponible</strong>
              <small>Si lo desactivas, los clientes lo ven como agotado.</small>
            </span>
          </label>

          <label className="check campo-ancho">
            <input type="checkbox" checked={form.destacado} onChange={set('destacado')} />
            <span>
              <strong>Destacado</strong>
              <small>Aparece primero en el menú de la app.</small>
            </span>
          </label>
        </div>

        {error && (
          <div className="alerta alerta-error" role="alert">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}

FormProducto.propTypes = {
  producto: PropTypes.object,
  cafeteriaId: PropTypes.string.isRequired,
  categorias: PropTypes.arrayOf(PropTypes.string),
  productos: PropTypes.arrayOf(PropTypes.object),
  monedas: PropTypes.arrayOf(PropTypes.object),
  puedeEditarTiempos: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onGuardado: PropTypes.func.isRequired,
}

export default FormProducto
