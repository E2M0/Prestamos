import api from './api'

// filtros: { buscar, estado }
export async function listarUsuarios(filtros = {}) {
  const { data } = await api.get('/usuarios', { params: filtros })
  return data.datos
}

export async function obtenerUsuario(id) {
  const { data } = await api.get(`/usuarios/${id}`)
  return data.datos
}

// Crea (id null) o modifica un usuario.
export async function guardarUsuario(id, payload) {
  const { data } = id ? await api.put(`/usuarios/${id}`, payload) : await api.post('/usuarios', payload)
  return data.datos
}

export async function cambiarEstadoUsuario(id, estado) {
  const { data } = await api.patch(`/usuarios/${id}/estado`, { estado })
  return data.datos
}

export async function cambiarClaveUsuario(id, clave) {
  const { data } = await api.put(`/usuarios/${id}/clave`, { clave })
  return data.datos
}
