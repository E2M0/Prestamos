import { Navigate, Route, Routes } from 'react-router-dom'
import RutaProtegida from './components/RutaProtegida'
import RutaPorRol from './components/RutaPorRol'
import LayoutPrincipal from './layouts/LayoutPrincipal'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Clientes from './pages/Clientes'
import Prestamos from './pages/Prestamos'
import Recibos from './pages/Recibos'
import Renovaciones from './pages/Renovaciones'
import TiposPrestamo from './pages/TiposPrestamo'
import Usuarios from './pages/Usuarios'
import MiCuenta from './pages/MiCuenta'
import NoEncontrada from './pages/NoEncontrada'

// Define el árbol de rutas: /login es público; el resto exige sesión y cuelga del layout principal.
// Las rutas de administración se protegen además por rol.
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Todo lo anidado aquí requiere sesión iniciada (RutaProtegida redirige a /login si no la hay) */}
      <Route element={<RutaProtegida />}>
        <Route element={<LayoutPrincipal />}>
          <Route index element={<Dashboard />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/prestamos" element={<Prestamos />} />
          <Route path="/recibos" element={<Recibos />} />
          <Route path="/cuenta" element={<MiCuenta />} />
          {/* Solo Administrador: define las reglas (tipos) y autoriza condonaciones (renovaciones) */}
          <Route element={<RutaPorRol roles={['Administrador']} />}>
            <Route path="/tipos-prestamo" element={<TiposPrestamo />} />
            <Route path="/renovaciones" element={<Renovaciones />} />
            <Route path="/usuarios" element={<Usuarios />} />
          </Route>
          <Route path="*" element={<NoEncontrada />} />
        </Route>
      </Route>

      {/* Alias: algunos servidores estáticos abren index.html directamente */}
      <Route path="/index.html" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
