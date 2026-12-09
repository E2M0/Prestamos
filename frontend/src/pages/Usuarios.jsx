import { useEffect, useMemo, useState } from 'react'
import { Save } from 'lucide-react'
import {
  cambiarClaveUsuario, cambiarEstadoUsuario, guardarUsuario, listarUsuarios, obtenerUsuario,
} from '../services/usuarioService'
import { aPayloadUsuario, requiereConfirmacion, ROLES, usuarioVacio, validarClave, validarUsuario } from '../utils/validacionesUsuario'
import Alerta from '../components/Alerta'
import Boton from '../components/Boton'
import Campo from '../components/Campo'
import CampoSelect from '../components/CampoSelect'
import Cargando from '../components/Cargando'
import ConfirmDialog from '../components/ConfirmDialog'
import Etiqueta from '../components/Etiqueta'
import ListaMantenimiento from '../components/ListaMantenimiento'
import Modal from '../components/Modal'
import SeccionForm from '../components/SeccionForm'
import useModalUrl from '../hooks/useModalUrl'
import '../styles/formularios.css'

// Administración de usuarios del sistema (ruta restringida al rol Administrador en App.jsx).
// Las reglas de contraseña y de rol se validan aquí y de nuevo en el servidor.

// Fuera del componente: ListaMantenimiento necesita una referencia estable.
const COLUMNAS = [
  { clave: 'usuario', titulo: 'Usuario' },
  { clave: 'nombre', titulo: 'Nombre' },
  { clave: 'rol', titulo: 'Rol' },
  { clave: 'estado', titulo: 'Estado', render: (f) => <Etiqueta estado={f.estado} /> },
]
const OPCIONES_ROL = ROLES.map((r) => ({ valor: r, etiqueta: r }))

// Pantalla (solo Administrador): lista de usuarios con sus acciones; el formulario se abre en un modal.
export default function Usuarios() {
    // version se incrementa para que ListaMantenimiento vuelva a cargar los datos tras guardar o cambiar estado.
  const [version, setVersion] = useState(0)
  const [aviso, setAviso] = useState(null) // { tipo, texto }
  const [modal, setModal] = useModalUrl() // null = cerrado; { id: null } = nuevo; { id: 5 } = editar
  const [objetivoEstado, setObjetivoEstado] = useState(null)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)

  const recargarLista = () => setVersion((v) => v + 1)

  function alGuardar(edicion) {
    setModal(null)
    setAviso({ tipo: 'exito', texto: edicion ? 'Usuario actualizado.' : 'Usuario registrado.' })
    recargarLista()
  }

    // Alterna Activo/Inactivo. Un usuario inactivo no puede iniciar sesión; sus datos no se borran.
  async function confirmarCambioEstado() {
    const nuevoEstado = objetivoEstado.estado === 'Activo' ? 'Inactivo' : 'Activo'
    setCambiandoEstado(true)
    try {
      await cambiarEstadoUsuario(objetivoEstado.id, nuevoEstado)
      setAviso({ tipo: 'exito', texto: `Usuario ${nuevoEstado === 'Activo' ? 'activado' : 'inactivado'}.` })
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
        cargar={listarUsuarios}
        version={version}
        columnas={COLUMNAS}
        placeholder="Buscar por usuario o nombre…"
        textoVacio="No hay usuarios"
        onNuevo={() => setModal({ id: null })}
        onEditar={(f) => setModal({ id: f.id })}
        onCambiarEstado={setObjetivoEstado}
      >
        {aviso && <div style={{ marginBottom: 16 }}><Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta></div>}
      </ListaMantenimiento>

      {modal && <FormularioUsuario usuarioId={modal.id} onCerrar={() => setModal(null)} onGuardado={alGuardar} />}

      <ConfirmDialog
        abierto={Boolean(objetivoEstado)}
        titulo={inactivando ? 'Inactivar usuario' : 'Activar usuario'}
        mensaje={
          inactivando
            ? `"${objetivoEstado?.usuario}" ya no podrá iniciar sesión. Sus datos se conservan.`
            : `"${objetivoEstado?.usuario}" volverá a poder iniciar sesión.`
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
// usuarioId null = usuario nuevo. Al editar, la contraseña es opcional: si se escribe una, se cambia.
// Cambiar el rol (o crear un Administrador) pide la contraseña de quien lo hace.
function FormularioUsuario({ usuarioId, onCerrar, onGuardado }) {
  const [usuario, setUsuario] = useState(usuarioVacio)
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [cargandoFicha, setCargandoFicha] = useState(Boolean(usuarioId))
  const [inicial, setInicial] = useState(usuarioVacio)   // valores al abrir, para detectar cambios sin guardar
  const [confirmarDescarte, setConfirmarDescarte] = useState(false)
  const esEdicion = Boolean(usuario.id)
  const cambiar = (parcial) => setUsuario((u) => ({ ...u, ...parcial }))

    // Al editar, carga la ficha del usuario; 'vigente' evita actualizar el estado si el modal se cerró antes de recibir la respuesta.
  useEffect(() => {
    if (!usuarioId) return undefined
    let vigente = true
    obtenerUsuario(usuarioId)
      .then((datos) => {
        if (!vigente) return
        const ficha = { ...usuarioVacio(), ...datos, rolOriginal: datos.rol }
        setUsuario(ficha)
        setInicial(ficha)
      })
      .catch((e) => vigente && setMensaje({ tipo: 'error', texto: e.message }))
      .finally(() => vigente && setCargandoFicha(false))
    return () => {
      vigente = false
    }
  }, [usuarioId])

  async function guardar() {
    setMensaje(null)
    const nuevos = validarUsuario(usuario)
        // En edición la contraseña solo se valida y se envía si se escribió algo; va en una llamada aparte.
    const cambiaClave = esEdicion && (usuario.clave !== '' || usuario.confirmarClave !== '')
    if (cambiaClave) Object.assign(nuevos, validarClave(usuario.clave, usuario.confirmarClave))
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      setMensaje({ tipo: 'error', texto: 'Revise los campos marcados en rojo.' })
      return
    }
    setGuardando(true)
    try {
      await guardarUsuario(usuario.id, aPayloadUsuario(usuario))
      if (cambiaClave) await cambiarClaveUsuario(usuario.id, usuario.clave)
      onGuardado(esEdicion)
    } catch (e) {
      setErrores(e.errores || {})
      setMensaje({ tipo: 'error', texto: e.message })
      setGuardando(false)
    }
  }

    // Campos editables comparados con sus valores iniciales para detectar cambios sin guardar.
  const hayCambios = useMemo(
    () => ['usuario', 'nombre', 'rol', 'clave', 'confirmarClave', 'claveAdmin'].some((k) => usuario[k] !== inicial[k]),
    [usuario, inicial],
  )

  // Cancelar, la X y Esc: si hay cambios sin guardar se pide confirmación antes de cerrar.
  function intentarCerrar() {
    if (confirmarDescarte || guardando) return
    if (hayCambios) setConfirmarDescarte(true)
    else onCerrar()
  }

  return (
    <>
      <Modal
        abierto
        titulo={usuarioId ? 'Editar usuario' : 'Nuevo usuario'}
        ancho="md"
        cerrarFuera={false}
        onCerrar={intentarCerrar}
        pie={
          <>
            <Boton variante="secundario" onClick={intentarCerrar}>Cancelar</Boton>
            <Boton icono={Save} cargando={guardando} disabled={cargandoFicha} onClick={guardar}>
              {usuarioId ? 'Guardar cambios' : 'Crear usuario'}
            </Boton>
          </>
        }
      >
        {mensaje && <div style={{ marginBottom: 16 }}><Alerta tipo={mensaje.tipo}>{mensaje.texto}</Alerta></div>}
        {cargandoFicha ? (
          <Cargando texto="Cargando usuario…" />
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            <SeccionForm titulo="Información del usuario">
              <div className="rejilla">
                <Campo
                  id="usuario-usuario"
                  etiqueta="Usuario"
                  maxLength={50}
                  autoComplete="off"
                  disabled={esEdicion}
                  value={usuario.usuario}
                  error={errores.usuario}
                  onChange={(e) => cambiar({ usuario: e.target.value })}
                />
                <Campo
                  id="usuario-nombre"
                  etiqueta="Nombre completo"
                  maxLength={100}
                  value={usuario.nombre}
                  error={errores.nombre}
                  onChange={(e) => cambiar({ nombre: e.target.value })}
                />
                <div className="rejilla__completo">
                  <CampoSelect
                    id="usuario-rol"
                    etiqueta={esEdicion ? 'Rol asignado' : 'Rol'}
                    opciones={OPCIONES_ROL}
                    value={usuario.rol}
                    error={errores.rol}
                    onChange={(e) => cambiar({ rol: e.target.value })}
                  />
                </div>
              </div>
            </SeccionForm>

            <SeccionForm
              titulo="Seguridad"
              descripcion={
                esEdicion
                  ? 'Completa estos campos únicamente si deseas cambiar la contraseña del usuario. Si los dejas vacíos, se conservará la contraseña actual'
                  : undefined
              }
            >
              <div style={{ display: 'grid', gap: 16 }}>
                <Campo
                  id="usuario-clave"
                  etiqueta={esEdicion ? 'Nueva contraseña' : 'Contraseña'}
                  type="password"
                  autoComplete="new-password"
                  value={usuario.clave}
                  error={errores.clave}
                  onChange={(e) => cambiar({ clave: e.target.value })}
                />
                <Campo
                  id="usuario-confirmarClave"
                  etiqueta={esEdicion ? 'Confirmar nueva contraseña' : 'Confirmar contraseña'}
                  type="password"
                  autoComplete="new-password"
                  value={usuario.confirmarClave}
                  error={errores.confirmarClave}
                  onChange={(e) => cambiar({ confirmarClave: e.target.value })}
                />
                {requiereConfirmacion(usuario) && (
                  <Campo
                    id="usuario-claveAdmin"
                    etiqueta="Su contraseña (para confirmar el cambio de rol)"
                    type="password"
                    autoComplete="current-password"
                    value={usuario.claveAdmin}
                    error={errores.claveAdmin}
                    onChange={(e) => cambiar({ claveAdmin: e.target.value })}
                  />
                )}
              </div>
            </SeccionForm>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        abierto={confirmarDescarte}
        titulo="Descartar cambios"
        mensaje="Hay cambios sin guardar. ¿Desea descartarlos y cerrar el formulario?"
        textoConfirmar="Descartar"
        textoCancelar="Seguir editando"
        peligro
        onConfirmar={onCerrar}
        onCancelar={() => setConfirmarDescarte(false)}
      />
    </>
  )
}
