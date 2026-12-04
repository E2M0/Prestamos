import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

// Estado del modal guardado en la URL: /ruta?modal=nuevo o /ruta?modal=editar&id=5.
// Al recargar la página (F5) el modal se vuelve a abrir, y el botón "atrás" del navegador lo cierra.
// Devuelve [modal, setModal] con la misma forma que useState: null = cerrado, { id: null } = nuevo, { id: 5 } = editar.
export default function useModalUrl() {
  const [params, setParams] = useSearchParams()
  const modo = params.get('modal')
  const id = Number(params.get('id'))

  const modal = useMemo(() => {
    if (modo === 'nuevo') return { id: null }
    if (modo === 'editar' && Number.isInteger(id) && id > 0) return { id }
    return null
  }, [modo, id])

  const setModal = useCallback((valor) => {
    const siguiente = new URLSearchParams(params)
    siguiente.delete('modal')
    siguiente.delete('id')
    if (valor) {
      siguiente.set('modal', valor.id ? 'editar' : 'nuevo')
      if (valor.id) siguiente.set('id', String(valor.id))
    }
    // Abrir agrega una entrada al historial; cerrar la reemplaza para que "atrás" no reabra el modal.
    setParams(siguiente, { replace: !valor })
  }, [params, setParams])

  return [modal, setModal]
}
