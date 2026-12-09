import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import {
  cambiarEstadoTipoPrestamo, guardarTipoPrestamo, listarTiposPrestamo, obtenerTipoPrestamo,
} from '../services/tipoPrestamoService'
import { aPayloadTipoPrestamo, tipoPrestamoVacio, validarTipoPrestamo } from '../utils/validacionesTipoPrestamo'
import Alerta from '../components/Alerta'
import Boton from '../components/Boton'
import Cargando from '../components/Cargando'
import ConfirmDialog from '../components/ConfirmDialog'
import Etiqueta from '../components/Etiqueta'
import ListaMantenimiento from '../components/ListaMantenimiento'
import Modal from '../components/Modal'
import CamposTipoPrestamo from '../components/prestamos/CamposTipoPrestamo'
import useModalUrl from '../hooks/useModalUrl'
import '../styles/formularios.css'

// Mantenimiento de tipos de préstamo (solo Administrador). Un tipo inactivo no se ofrece en préstamos nuevos.
// Las validaciones del formulario se repiten en el servidor.

// Fuera del componente: ListaMantenimiento necesita una referencia estable.
const COLUMNAS = [
  { clave: 'nombre', titulo: 'Nombre' },
  { clave: 'descripcion', titulo: 'Descripción', render: (f) => f.descripcion || '—' },
  { clave: 'prestamos', titulo: 'Préstamos' },
  { clave: 'estado', titulo: 'Estado', render: (f) => <Etiqueta estado={f.estado} /> },
]

// Pantalla: lista de tipos de préstamo con sus acciones; el formulario se abre en un modal.
export default function TiposPrestamo() {
    // version se incrementa para que ListaMantenimiento vuelva a cargar los datos.
  const [version, setVersion] = useState(0)
  const [aviso, setAviso] = useState(null) // { tipo, texto }
  const [modal, setModal] = useModalUrl() // null = cerrado; { id: null } = nuevo; { id: 5 } = editar
  const [objetivoEstado, setObjetivoEstado] = useState(null)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)

  const recargarLista = () => setVersion((v) => v + 1)

  function alGuardar(edicion) {
    setModal(null)
    setAviso({ tipo: 'exito', texto: edicion ? 'Tipo de préstamo actualizado.' : 'Tipo de préstamo registrado.' })
    recargarLista()
  }

    // Alterna Activo/Inactivo; los préstamos ya registrados con el tipo no cambian.
  async function confirmarCambioEstado() {
    const nuevoEstado = objetivoEstado.estado === 'Activo' ? 'Inactivo' : 'Activo'
    setCambiandoEstado(true)
    try {
      await cambiarEstadoTipoPrestamo(objetivoEstado.id, nuevoEstado)
      setAviso({ tipo: 'exito', texto: `Tipo de préstamo ${nuevoEstado === 'Activo' ? 'activado' : 'inactivado'}.` })
      recargarLista()
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message })
    } finally {
      setCambiandoEstado(false)
      setObjetivoEstado(null)
    }
  }

  const inactivando = objetivoEstado?.estado === 'Activo'

  return (
    <div>
      <ListaMantenimiento
        cargar={listarTiposPrestamo}
        version={version}
        columnas={COLUMNAS}
        placeholder="Buscar por nombre o descripción…"
        textoVacio="No hay tipos de préstamo"
        onNuevo={() => setModal({ id: null })}
        onEditar={(f) => setModal({ id: f.id })}
        onCambiarEstado={setObjetivoEstado}
      >
        {aviso && <div style={{ marginBottom: 16 }}><Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta></div>}
      </ListaMantenimiento>

      {modal && <FormularioTipo tipoId={modal.id} onCerrar={() => setModal(null)} onGuardado={alGuardar} />}

      <ConfirmDialog
        abierto={Boolean(objetivoEstado)}
        titulo={inactivando ? 'Inactivar tipo de préstamo' : 'Activar tipo de préstamo'}
        mensaje={
          inactivando
            ? `"${objetivoEstado?.nombre}" dejará de estar disponible para préstamos nuevos. Los préstamos existentes no cambian.`
            : `"${objetivoEstado?.nombre}" volverá a estar disponible para préstamos nuevos.`
        }
        textoConfirmar={inactivando ? 'Inactivar' : 'Activar'}
        peligro={inactivando}
        cargando={cambiandoEstado}
        onConfirmar={confirmarCambioEstado}
        onCancelar={() => setObjetivoEstado(null)}
      />
    </div>
  )
}

// Formulario dentro de un modal. Solo existe mientras el modal está abierto, así que siempre empieza limpio.
// tipoId null = tipo nuevo.
function FormularioTipo({ tipoId, onCerrar, onGuardado }) {
  const [tipo, setTipo] = useState(tipoPrestamoVacio)
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [cargandoFicha, setCargandoFicha] = useState(Boolean(tipoId))
  const esEdicion = Boolean(tipo.id)

    // Al editar, carga la ficha del tipo; 'vigente' evita actualizar el estado si el modal se cerró antes de recibir la respuesta.
  useEffect(() => {
    if (!tipoId) return undefined
    let vigente = true
    obtenerTipoPrestamo(tipoId)
      .then((datos) => vigente && setTipo(datos))
      .catch((e) => vigente && setMensaje({ tipo: 'error', texto: e.message }))
      .finally(() => vigente && setCargandoFicha(false))
    return () => {
      vigente = false
    }
  }, [tipoId])

  async function guardar() {
    setMensaje(null)
    const nuevos = validarTipoPrestamo(tipo)
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      setMensaje({ tipo: 'error', texto: 'Revise los campos marcados en rojo.' })
      return
    }
    setGuardando(true)
    try {
      await guardarTipoPrestamo(tipo.id, aPayloadTipoPrestamo(tipo))
      onGuardado(esEdicion)
    } catch (e) {
      setErrores(e.errores || {})
      setMensaje({ tipo: 'error', texto: e.message })
      setGuardando(false)
    }
  }

  return (
    <Modal
      abierto
      titulo={tipoId ? 'Editar tipo de préstamo' : 'Nuevo tipo de préstamo'}
      ancho="md"
      cerrarFuera={false}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton icono={Save} cargando={guardando} disabled={cargandoFicha} onClick={guardar}>Guardar</Boton>
        </>
      }
    >
      {mensaje && <div style={{ marginBottom: 16 }}><Alerta tipo={mensaje.tipo}>{mensaje.texto}</Alerta></div>}
      {cargandoFicha ? (
        <Cargando texto="Cargando tipo de préstamo…" />
      ) : (
        <>
          <CamposTipoPrestamo
            prefijoId="tipo"
            valor={tipo}
            onCambio={(p) => setTipo((t) => ({ ...t, ...p }))}
            errores={errores}
          />
          {esEdicion && <p className="nota">Préstamos registrados con este tipo: {tipo.prestamos}</p>}
        </>
      )}
    </Modal>
  )
}
