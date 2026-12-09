import { useEffect, useId, useState } from 'react'
import PropTypes from 'prop-types'
import ErrorCampo from './ErrorCampo'
import { IconCheck, IconPlus, IconSchool } from './Icons'
import { getEscuelas } from '../services/api'
import { limpiar, sugerir } from '../utils/texto'
import { coincidencia } from '../utils/escuela'

/**
 * Escuela escrita a mano con sugerencias del catálogo. Si lo escrito no está en el
 * catálogo, es una escuela nueva y se pide también su ciudad.
 *
 * `onChange` recibe una función que transforma el valor anterior, para no perder
 * cambios cuando el catálogo termina de cargar mientras el usuario escribe.
 */
export const CampoEscuela = ({ valor, onChange, errores = {}, etiqueta = 'Escuela', autoFocus = false }) => {
  const id = useId()
  const listaId = `${id}-lista`
  const [catalogo, setCatalogo] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorCatalogo, setErrorCatalogo] = useState(false)
  const [abierta, setAbierta] = useState(false)
  const [activa, setActiva] = useState(-1)

  useEffect(() => {
    let cancelado = false
    getEscuelas()
      .then((lista) => {
        if (cancelado) return
        setCatalogo(lista)
        // Si ya había escrito algo antes de que cargara, se vuelve a comparar
        onChange((v) => ({ ...v, escuela: coincidencia(lista, v.texto) }))
      })
      .catch(() => {
        if (!cancelado) setErrorCatalogo(true)
      })
      .finally(() => {
        if (!cancelado) setCargando(false)
      })
    return () => {
      cancelado = true
    }
    // Solo al montar: onChange cambia en cada render del formulario
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sugerencias = sugerir(catalogo, valor.texto, (e) => [e.nombre, e.clave, e.ciudad]).filter(
    (e) => e.id !== valor.escuela?.id,
  )
  const mostrarLista = abierta && sugerencias.length > 0
  const esNueva = !valor.escuela && limpiar(valor.texto).length > 0
  // La ciudad se pide hasta que ya no está eligiendo de la lista
  const pedirCiudad = esNueva && !mostrarLista

  const escribir = (texto) => {
    onChange((v) => ({ ...v, texto, escuela: coincidencia(catalogo, texto) }))
    setAbierta(true)
    setActiva(-1)
  }

  const elegir = (escuela) => {
    onChange((v) => ({ ...v, texto: escuela.nombre, escuela, ciudad: '' }))
    setAbierta(false)
    setActiva(-1)
  }

  const alTeclear = (event) => {
    if (!mostrarLista) {
      if (event.key === 'ArrowDown' && sugerencias.length > 0) setAbierta(true)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiva((i) => (i + 1) % sugerencias.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiva((i) => (i <= 0 ? sugerencias.length - 1 : i - 1))
    } else if (event.key === 'Enter' && activa >= 0) {
      event.preventDefault()
      elegir(sugerencias[activa])
    } else if (event.key === 'Escape') {
      setAbierta(false)
    }
  }

  const ayudaId = `${id}-ayuda`
  const errorId = `${id}-error`

  return (
    <>
      <div className="campo campo-ancho">
        <label htmlFor={id} className="campo-label requerido">
          {etiqueta}
        </label>
        <div className="combo">
          <IconSchool size={18} className="combo-icono" />
          <input
            id={id}
            className="input combo-input"
            value={valor.texto}
            onChange={(e) => escribir(e.target.value)}
            onKeyDown={alTeclear}
            onFocus={() => setAbierta(true)}
            onBlur={() => setAbierta(false)}
            placeholder={cargando ? 'Cargando escuelas…' : 'Escribe el nombre o la clave, ej. ULSA'}
            autoComplete="off"
            autoFocus={autoFocus}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={mostrarLista}
            aria-controls={listaId}
            aria-activedescendant={mostrarLista && activa >= 0 ? `${listaId}-${activa}` : undefined}
            aria-invalid={errores.escuela ? 'true' : undefined}
            aria-describedby={errores.escuela ? errorId : ayudaId}
          />
          {mostrarLista && (
            <ul id={listaId} className="combo-lista" role="listbox" aria-label="Escuelas sugeridas">
              {sugerencias.map((e, i) => (
                <li
                  key={e.id}
                  id={`${listaId}-${i}`}
                  role="option"
                  aria-selected={i === activa}
                  className={`combo-opcion${i === activa ? ' is-activa' : ''}`}
                  // mousedown evita que el campo pierda el foco antes de elegir
                  onMouseDown={(ev) => ev.preventDefault()}
                  onClick={() => elegir(e)}
                  onMouseEnter={() => setActiva(i)}
                >
                  <span className="combo-opcion-nombre">{e.nombre}</span>
                  <span className="combo-opcion-detalle">
                    {e.clave && e.clave !== e.nombre ? `${e.clave} · ${e.ciudad}` : e.ciudad}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ErrorCampo id={errorId} mensaje={errores.escuela} />
        {!errores.escuela && (
          <span id={ayudaId} className="campo-sub">
            {valor.escuela ? (
              <span className="campo-ok">
                <IconCheck size={15} /> Escuela registrada · {valor.escuela.ciudad}
              </span>
            ) : esNueva ? (
              <span className="con-icono">
                <IconPlus size={15} /> Escuela nueva: se agregará al catálogo.
              </span>
            ) : errorCatalogo ? (
              'No se pudo cargar la lista de escuelas. Escribe el nombre y la ciudad.'
            ) : (
              'Elige una de la lista. Si tu escuela no aparece, escribe su nombre completo.'
            )}
          </span>
        )}
      </div>

      {pedirCiudad && (
        <label className="campo campo-ancho">
          <span className="campo-label requerido">Ciudad de la escuela</span>
          <input
            className="input"
            value={valor.ciudad}
            onChange={(e) => {
              const ciudad = e.target.value
              onChange((v) => ({ ...v, ciudad }))
            }}
            placeholder="Ej. Ciudad de México"
            autoComplete="address-level2"
            aria-invalid={errores.ciudad ? 'true' : undefined}
            aria-describedby={errores.ciudad ? `${id}-error-ciudad` : undefined}
          />
          <ErrorCampo id={`${id}-error-ciudad`} mensaje={errores.ciudad} />
        </label>
      )}
    </>
  )
}

CampoEscuela.propTypes = {
  valor: PropTypes.shape({
    texto: PropTypes.string.isRequired,
    ciudad: PropTypes.string.isRequired,
    escuela: PropTypes.shape({
      id: PropTypes.string.isRequired,
      nombre: PropTypes.string.isRequired,
      ciudad: PropTypes.string,
      clave: PropTypes.string,
    }),
  }).isRequired,
  onChange: PropTypes.func.isRequired,
  errores: PropTypes.shape({ escuela: PropTypes.string, ciudad: PropTypes.string }),
  etiqueta: PropTypes.string,
  autoFocus: PropTypes.bool,
}

export default CampoEscuela
