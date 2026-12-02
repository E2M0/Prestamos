import { useEffect, useState } from 'react'
import { Pencil, Plus, Power, Search } from 'lucide-react'
import useDebounce from '../hooks/useDebounce'
import Alerta from './Alerta'
import Boton from './Boton'
import Cargando from './Cargando'
import EstadoVacio from './EstadoVacio'
import Tabla from './Tabla'
import '../styles/formularios.css'

const OPCIONES_ESTADO = [
  { valor: '', etiqueta: 'Todos los estados' },
  { valor: 'Activo', etiqueta: 'Activos' },
  { valor: 'Inactivo', etiqueta: 'Inactivos' },
]

// Lista de un mantenimiento (clientes, tipos de préstamo...): buscador, filtro de estado, botón Nuevo y una
// tabla con los botones Editar e Inactivar / Activar en cada fila. El formulario lo abre la pantalla en un modal.
//  - cargar(filtros): Promise<array>; debe ser una función estable (definida fuera del componente).
//  - version: cambia cuando la pantalla quiere volver a consultar la lista (por ejemplo, tras guardar).
//  - columnas: [{ clave, titulo, render? }] (la columna de acciones se agrega aquí).
//  - children: se muestra entre la barra y la tabla (avisos de la pantalla).
export default function ListaMantenimiento({
  cargar, version, columnas, placeholder, textoVacio, onNuevo, onEditar, onCambiarEstado, children,
}) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState('')
  const [filas, setFilas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [reintento, setReintento] = useState(0)
  const textoDiferido = useDebounce(texto, 300)

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError('')
    cargar({ buscar: textoDiferido, estado })
      .then((datos) => vigente && setFilas(datos))
      .catch((e) => vigente && setError(e.message))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [cargar, textoDiferido, estado, version, reintento])

  const columnasConAcciones = [
    ...columnas,
    {
      clave: 'acciones',
      titulo: 'Acciones',
      render: (fila) => (
        <div className="acciones-fila">
          <Boton variante="secundario" tamano="pequeno" icono={Pencil} onClick={() => onEditar(fila)}>Editar</Boton>
          <Boton
            variante={fila.estado === 'Activo' ? 'peligro' : 'secundario'}
            tamano="pequeno"
            icono={Power}
            onClick={() => onCambiarEstado(fila)}
          >
            {fila.estado === 'Activo' ? 'Inactivar' : 'Activar'}
          </Boton>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="barra-lista">
        <div className="consulta__buscador">
          <Search size={16} />
          <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={placeholder} aria-label="Buscar" />
        </div>
        <label className="consulta__filtro">
          <span className="sr-only">Estado</span>
          <select aria-label="Estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
            {OPCIONES_ESTADO.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
          </select>
        </label>
        <Boton icono={Plus} onClick={onNuevo}>Nuevo</Boton>
      </div>

      {children}

      {error && (
        <Alerta tipo="error" accion={<Boton variante="secundario" tamano="pequeno" onClick={() => setReintento((n) => n + 1)}>Reintentar</Boton>}>
          {error}
        </Alerta>
      )}
      {!error && cargando && !filas.length && <Cargando texto="Cargando…" />}
      {!error && !cargando && !filas.length && <EstadoVacio titulo={textoVacio} compacto />}
      {!error && filas.length > 0 && <Tabla columnas={columnasConAcciones} filas={filas} onDobleClic={onEditar} />}
    </div>
  )
}
