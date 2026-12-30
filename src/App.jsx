import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { registrarRuta } from './lib/usoModulos'
import { AuthProvider, useAuth } from './lib/AuthProvider'
import { Icon } from './lib/icons'
import Marco from './components/Marco'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Mapa from './pages/Mapa'
import Solicitudes from './pages/Solicitudes'
import Asignaciones from './pages/Asignaciones'
import Admin from './pages/Admin'
import Actas from './pages/Actas'
import Informes from './pages/Informes'
import Gastos from './pages/Gastos'
import Ficha from './pages/Ficha'
import ActaPublica from './pages/ActaPublica'
import NotFound from './pages/NotFound'
import MenuPrincipal from './pages/MenuPrincipal'
import RecobrosInicio from './pages/recobros/Inicio'
import RecobroTipo from './pages/recobros/Tipo'
import RecobroCorrectivos from './pages/recobros/Correctivos'
import HistorialRecobros from './pages/recobros/Historial'
import { TIPOS_RECOBRO } from './lib/recobros'
import ModuloInicio, { SubmoduloEnConstruccion } from './pages/modulos/ModuloSubmodulos'
import { MODULO_FLOTA } from './lib/gestionFlota'
import { MODULO_OPERACIONES } from './lib/operaciones'
import InventarioInicio from './pages/inventario/Inicio'
import InventarioTecnico from './pages/inventario/Tecnico'
import InventarioComercial from './pages/inventario/Comercial'
import Spinner from './components/Spinner'

// Pantallas de Sustitutos y Administrador: el mismo menú lateral de toda la app.
function Shell({ children }) {
  // El mapa va de borde a borde de la pantalla; las demás pantallas llevan su margen normal.
  const { pathname } = useLocation()
  return <Marco className={pathname === '/mapa' ? 'p-0' : undefined}>{children}</Marco>
}

function Gate({ children }) {
  const { session, profile, profileError, loading, signOut } = useAuth()

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>
  if (!session) return <Login />
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-sm text-center bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <Icon name="AlertTriangle" className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          <p className="font-bold text-slate-800">{profileError ? 'Error consultando tu perfil' : 'Acceso no autorizado'}</p>
          <p className="text-sm text-slate-500 mt-1">
            {profileError ? profileError : 'Este portal es solo para correos @rentandes.com.'}
          </p>
          <button onClick={signOut} className="mt-4 text-sm font-bold text-emerald-700 hover:underline">Volver a intentar</button>
        </div>
      </div>
    )
  }
  return children
}

// Cuenta a qué módulos entra cada persona, para ordenar el menú principal por uso.
function RegistrarUso() {
  const { pathname } = useLocation()
  useEffect(() => { registrarRuta(pathname) }, [pathname])
  return null
}

function RequireAdmin({ children }) {
  const { isAdmin } = useAuth()
  return isAdmin ? children : <Navigate to="/" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <RegistrarUso />
        <Routes>
          {/* Sin login: el cliente entra con el enlace que le comparte el gestor, fuera del Gate de Google OAuth. */}
          <Route path="/acta-publica/:token" element={<ActaPublica />} />
          <Route path="/*" element={
            <Gate>
              {/* Despues del login se llega al menu principal ("/"); desde ahi se entra a cada modulo. */}
              <Routes>
                <Route path="/" element={<MenuPrincipal />} />
                <Route path="/inventario" element={<InventarioInicio />} />
                <Route path="/inventario/tecnico" element={<InventarioTecnico />} />
                <Route path="/inventario/comercial" element={<InventarioComercial />} />
                <Route path="/recobros" element={<RecobrosInicio />} />
                {/* Cada tipo: portada con las dos opciones, formulario (solo los que ya funcionan) e historial. */}
                {TIPOS_RECOBRO.flatMap(({ id, to }) => [
                  <Route key={to} path={to} element={<RecobroTipo ruta={to} />} />,
                  <Route key={`${to}/nuevo`} path={`${to}/nuevo`} element={id === 'correctivos' ? <RecobroCorrectivos ruta={to} /> : <Navigate to={to} replace />} />,
                  <Route key={`${to}/historial`} path={`${to}/historial`} element={<HistorialRecobros ruta={to} />} />,
                ])}
                <Route path={MODULO_FLOTA.base} element={<RequireAdmin><ModuloInicio modulo={MODULO_FLOTA} /></RequireAdmin>} />
                {MODULO_FLOTA.submodulos.map(({ to: ruta }) => (
                  <Route key={ruta} path={ruta} element={<RequireAdmin><SubmoduloEnConstruccion modulo={MODULO_FLOTA} ruta={ruta} /></RequireAdmin>} />
                ))}
                <Route path={MODULO_OPERACIONES.base} element={<ModuloInicio modulo={MODULO_OPERACIONES} />} />
                {MODULO_OPERACIONES.submodulos.map(({ to: ruta }) => (
                  <Route key={ruta} path={ruta} element={<SubmoduloEnConstruccion modulo={MODULO_OPERACIONES} ruta={ruta} />} />
                ))}
                <Route path="/*" element={
                  <Shell>
                    <Routes>
                      <Route path="/sustitutos" element={<Dashboard />} />
                      <Route path="/flota/:id" element={<Ficha />} />
                      <Route path="/mapa" element={<Mapa />} />
                      <Route path="/solicitudes" element={<Solicitudes />} />
                      <Route path="/asignaciones" element={<RequireAdmin><Asignaciones /></RequireAdmin>} />
                      <Route path="/actas" element={<Actas />} />
                      <Route path="/informes" element={<Informes />} />
                      <Route path="/gastos" element={<Gastos />} />
                      <Route path="/admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Shell>
                } />
              </Routes>
            </Gate>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
