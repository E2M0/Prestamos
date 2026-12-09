import { useState } from 'react'
import { Save } from 'lucide-react'
import { cambiarMiClave } from '../services/authService'
import { validarClave } from '../utils/validacionesUsuario'
import useAutenticacion from '../hooks/useAutenticacion'
import Alerta from '../components/Alerta'
import Boton from '../components/Boton'
import Campo from '../components/Campo'
import Etiqueta from '../components/Etiqueta'
import SeccionForm from '../components/SeccionForm'
import '../styles/formularios.css'

// Datos de la cuenta con sesión y cambio de contraseña propia. Disponible para todos los roles.

const VACIO = { actual: '', clave: '', confirmarClave: '' }

// Pantalla para cualquier usuario con sesión: cambia su propia contraseña indicando la actual.
export default function MiCuenta() {
  const { usuario } = useAutenticacion()
  const [form, setForm] = useState(VACIO)
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState(null) // { tipo: 'error' | 'exito', texto }
  const [guardando, setGuardando] = useState(false)
  const cambiar = (parcial) => setForm((f) => ({ ...f, ...parcial }))

  async function guardar(evento) {
    evento.preventDefault()
    setMensaje(null)
        // Validaciones locales; el servidor verifica además que la contraseña actual sea correcta.
    const nuevos = validarClave(form.clave, form.confirmarClave)
    if (!form.actual) nuevos.actual = 'Ingrese su contraseña actual.'
    else if (!nuevos.clave && form.clave === form.actual) nuevos.clave = 'La contraseña nueva debe ser distinta de la actual.'
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      setMensaje({ tipo: 'error', texto: 'Revise los campos marcados en rojo.' })
      return
    }
    setGuardando(true)
    try {
      await cambiarMiClave(form.actual, form.clave)
      setForm(VACIO)
      setMensaje({ tipo: 'exito', texto: 'Contraseña actualizada.' })
    } catch (e) {
      setErrores(e.errores || {})
      setMensaje({ tipo: 'error', texto: e.message })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div style={{ maxWidth: 560, display: 'grid', gap: 16 }}>
      <SeccionForm titulo="Información de la cuenta">
        <dl className="resumen-cliente__datos">
          <div>
            <dt>Nombre completo</dt>
            <dd>{usuario?.nombre}</dd>
          </div>
          <div>
            <dt>Nombre de usuario</dt>
            <dd>{usuario?.usuario}</dd>
          </div>
          <div>
            <dt>Rol asignado</dt>
            <dd>{usuario?.rol}</dd>
          </div>
          <div>
            <dt>Estado de la cuenta</dt>
            <dd><Etiqueta estado={usuario?.estado} /></dd>
          </div>
        </dl>
      </SeccionForm>

      <form onSubmit={guardar} noValidate>
        {mensaje && <div style={{ marginBottom: 16 }}><Alerta tipo={mensaje.tipo}>{mensaje.texto}</Alerta></div>}
        <SeccionForm titulo="Seguridad de la cuenta">
          <div style={{ display: 'grid', gap: 16 }}>
            <Campo
              id="cuenta-actual"
              etiqueta="Contraseña actual"
              type="password"
              autoComplete="current-password"
              value={form.actual}
              error={errores.actual}
              onChange={(e) => cambiar({ actual: e.target.value })}
            />
            <Campo
              id="cuenta-clave"
              etiqueta="Nueva contraseña"
              type="password"
              autoComplete="new-password"
              value={form.clave}
              error={errores.clave}
              onChange={(e) => cambiar({ clave: e.target.value })}
            />
            <Campo
              id="cuenta-confirmar"
              etiqueta="Confirmar nueva contraseña"
              type="password"
              autoComplete="new-password"
              value={form.confirmarClave}
              error={errores.confirmarClave}
              onChange={(e) => cambiar({ confirmarClave: e.target.value })}
            />
            <div>
              <Boton type="submit" icono={Save} cargando={guardando}>Actualizar contraseña</Boton>
            </div>
          </div>
        </SeccionForm>
      </form>
    </div>
  )
}
