import api from './api'

// Devuelve el usuario conectado o null.
export async function obtenerSesion() {
  const { data } = await api.get('/auth/yo')
  return data.datos
}

export async function iniciarSesion(usuario, clave) {
  const { data } = await api.post('/auth/login', { usuario, clave })
  return data.datos
}

export async function cerrarSesion() {
  await api.post('/auth/logout')
}

// Cambia la contraseña del usuario conectado; exige la contraseña actual.
export async function cambiarMiClave(actual, clave) {
  await api.put('/auth/clave', { actual, clave })
}
