import { Loader2 } from 'lucide-react'

// Indicador de carga reutilizable. Con pantalla=true ocupa toda la ventana; si no, se integra en la página.
export default function Cargando({ texto = 'Cargando…', pantalla = false }) {
  return (
    <div className={`cargando${pantalla ? ' cargando--pantalla' : ''}`} role="status">
      <Loader2 className="girar" size={20} />
      {texto}
    </div>
  )
}
