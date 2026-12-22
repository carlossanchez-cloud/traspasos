import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom'
import { registrarRuta } from './lib/usoModulos'
import { AuthProvider, useAuth } from './lib/AuthProvider'
import { Icon } from './lib/icons'
import { rolLabel } from './lib/roles'
import { usePendientes } from './lib/usePendientes'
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
import ModuloProximo from './pages/ModuloProximo'
import { TEXTO_RECOBROS } from './lib/recobros'
import ModuloInicio, { SubmoduloEnConstruccion } from './pages/modulos/ModuloSubmodulos'
import { MODULO_FLOTA } from './lib/gestionFlota'
import { MODULO_OPERACIONES } from './lib/operaciones'
import InventarioInicio from './pages/inventario/Inicio'
import InventarioTecnico from './pages/inventario/Tecnico'
import InventarioComercial from './pages/inventario/Comercial'
import Spinner from './components/Spinner'

const NAV = [
  { to: '/sustitutos', label: 'Flota', icon: 'Car', end: true },
  { to: '/mapa', label: 'Mapa', icon: 'Map' },
  { to: '/solicitudes', label: 'Solicitar', icon: 'ClipboardList' },
  { to: '/asignaciones', label: 'Asignaciones', icon: 'CheckCircle', soloAdmin: true, contador: true },
  { to: '/actas', label: 'Actas', icon: 'FileText' },
  { to: '/informes', label: 'Informes', icon: 'Download' },
  { to: '/gastos', label: 'Gastos', icon: 'Fuel' },
]

function navClass({ isActive }) {
  return `flex items-center gap-2 px-4 py-3 text-sm font-medium shrink-0 border-b border-white/5 md:border-b-0 ${isActive ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-white/5'}`
}

function Shell({ children }) {
  const { profile, isAdmin, signOut } = useAuth()
  const pendientes = usePendientes(isAdmin)
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <nav className="md:w-56 shrink-0 bg-slate-900 text-slate-100 flex md:flex-col justify-between md:sticky md:top-0 md:h-screen md:overflow-y-auto">
        <div className="flex md:flex-col overflow-x-auto md:overflow-visible">
          <div className="hidden md:block px-4 py-5">
            <img src="/rentandes-logo-blanco.png" alt="rentandes" className="h-6 w-auto mb-1.5" />
            <p className="text-xs text-slate-400">Flota Sustitutos</p>
          </div>
          <NavLink to="/" end className={navClass}>
            <Icon name="Menu" className="w-4 h-4" /> Menú principal
          </NavLink>
          {NAV.filter((item) => !item.soloAdmin || isAdmin).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              <Icon name={item.icon} className="w-4 h-4" /> {item.label}
              {item.contador && pendientes > 0 && (
                <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-black flex items-center justify-center"
                  title={`${pendientes} solicitud(es) pendiente(s) de asignar`}>
                  {pendientes}
                </span>
              )}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              <Icon name="Shield" className="w-4 h-4" /> Administrador
            </NavLink>
          )}
        </div>
        <div className="hidden md:flex flex-col gap-2 px-4 py-4 border-t border-white/10 text-xs text-slate-400">
          <span className="truncate">{profile?.email}</span>
          <span className="text-[11px] text-slate-500">{rolLabel(profile?.role)}</span>
          <button onClick={signOut} className="flex items-center gap-1.5 text-slate-300 hover:text-white">
            <Icon name="LogOut" className="w-3.5 h-3.5" /> Cerrar sesión
          </button>
        </div>
      </nav>
      <main className="flex-1 min-w-0 p-4 md:p-8 overflow-x-clip">{children}</main>
    </div>
  )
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
                <Route path="/recobros" element={<ModuloProximo titulo="Recobros" texto={TEXTO_RECOBROS} />} />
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
