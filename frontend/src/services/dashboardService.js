import api from './api'

// Consulta GET /dashboard y devuelve el objeto de datos: indicadores y series para los gráficos.
export async function obtenerResumen() {
  const { data } = await api.get('/dashboard')
  return data.datos
}
