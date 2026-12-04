// Mismas reglas que UsuarioService.php (el servidor siempre vuelve a validar).
const limpio = (v) => String(v ?? '').trim().replace(/\s+/g, ' ')

export const CLAVE_MINIMA = 8
export const ROLES = ['Administrador', 'Cajero']
const PATRON_NOMBRE = /^\p{L}[\p{L} .'-]*$/u
const PATRON_USUARIO = /^[A-Za-z0-9._-]{3,50}$/

export const usuarioVacio = () => ({
  id: null, usuario: '', nombre: '', rol: '', estado: 'Activo', clave: '', confirmarClave: '', claveAdmin: '', rolOriginal: '',
})

// Cambiar el rol de un usuario (dar o quitar Administrador) y crear un Administrador exigen confirmar con la
// contraseña de quien lo hace.
export const requiereConfirmacion = (u) => (u.id ? u.rol !== '' && u.rol !== u.rolOriginal : u.rol === 'Administrador')

export function validarUsuario(u) {
  const e = {}
  const esNuevo = !u.id
  if (esNuevo && !PATRON_USUARIO.test(u.usuario)) {
    e.usuario = 'Use de 3 a 50 caracteres: letras, números, punto, guion o guion bajo (sin espacios).'
  }
  const largo = limpio(u.nombre).length
  if (largo < 2 || largo > 100) e.nombre = 'Ingrese el nombre (entre 2 y 100 caracteres).'
  else if (!PATRON_NOMBRE.test(limpio(u.nombre))) e.nombre = 'El nombre solo puede tener letras y espacios, sin números.'
  if (!ROLES.includes(u.rol)) e.rol = 'Seleccione el rol.'
  if (esNuevo) {
    Object.assign(e, validarClave(u.clave, u.confirmarClave))
  }
  if (requiereConfirmacion(u) && !u.claveAdmin) e.claveAdmin = 'Ingrese su contraseña para confirmar el cambio de rol.'
  return e
}

export function validarClave(clave, confirmar) {
  const e = {}
  const texto = String(clave ?? '')
  if (texto.length < CLAVE_MINIMA) e.clave = `La contraseña debe tener al menos ${CLAVE_MINIMA} caracteres.`
  else if (!/\p{Lu}/u.test(texto) || !/\p{Ll}/u.test(texto) || !/\d/.test(texto)) e.clave = 'La contraseña debe tener mayúscula, minúscula y número.'
  else if (clave !== confirmar) e.confirmarClave = 'Las contraseñas no coinciden.'
  return e
}

export function aPayloadUsuario(u) {
  const base = { nombre: limpio(u.nombre), rol: u.rol }
  if (requiereConfirmacion(u)) base.claveAdmin = u.claveAdmin
  return u.id ? base : { ...base, usuario: u.usuario.trim(), clave: u.clave }
}
