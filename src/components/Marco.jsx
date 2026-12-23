import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CaretLeft, List, SignOut, X } from '@phosphor-icons/react'
import { useAuth } from '../lib/AuthProvider'
import { usePendientes } from '../lib/usePendientes'
import { rolLabel } from '../lib/roles'
import { moduloDeRuta } from '../lib/usoModulos'
import { ADMIN, MODULOS, moduloPorId, pantallaActiva } from '../lib/navegacion'
import { Icono, Emblema } from './Icono'
import { useNombre } from '../lib/useNombre'

const iniciales = (t) => t.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
// Marco de toda la app: menú lateral petróleo en computador y barra superior con menú desplegable en celular.
// En el menú principal muestra los módulos; dentro de un módulo, el emblema del módulo y sus pantallas.
// `pendientes` ({ solicitudes, actas }, los números rojos): si quien lo usa ya los contó, se pasan para no
// consultarlos dos veces.
export default function Marco({ children, fondo = 'bg-slate-50', className = 'p-4 md:p-8', pendientes: pendientesDados }) {
  const { profile, isAdmin, signOut } = useAuth()
  const contados = usePendientes(isAdmin, pendientesDados === undefined)
  const pendientes = pendientesDados ?? contados
  const { nombre, correo } = useNombre()
  const { pathname } = useLocation()
  const [abierto, setAbierto] = useState(false)
  const modulo = moduloPorId(moduloDeRuta(pathname))

  const menu = (
    <Menu modulo={modulo} ruta={pathname} isAdmin={isAdmin} pendientes={pendientes} cerrar={() => setAbierto(false)}
      usuario={{ nombre, correo, rol: profile?.role }} signOut={signOut} />
  )
  return (
    <div className={`min-h-screen ${fondo} lg:flex`}>
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-petroleo-800 sticky top-0 h-screen">{menu}</aside>

      {/* Celular y tablet: barra superior; el menú se abre encima */}
      <header className="lg:hidden sticky top-0 z-30 bg-petroleo-800 text-white px-3 py-2.5 flex items-center gap-3">
        <button onClick={() => setAbierto(true)} aria-label="Abrir menú" className="w-10 h-10 grid place-items-center rounded-lg hover:bg-white/10"><List weight="bold" className="w-6 h-6" /></button>
        <Link to="/" className="shrink-0"><img src="/rentandes-logo-blanco.png" alt="rentandes" className="h-7 w-auto" /></Link>
        {modulo && <span className="ml-auto flex items-center gap-2 text-sm font-bold truncate"><Emblema icono={modulo.icono} tamano="sm" variante="menta" />{modulo.titulo}</span>}
      </header>
      {abierto && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 max-w-[85%] bg-petroleo-800 flex flex-col shadow-2xl">
            <button onClick={() => setAbierto(false)} aria-label="Cerrar menú" className="self-end m-2 w-10 h-10 grid place-items-center rounded-lg text-petroleo-100 hover:bg-white/10"><X weight="bold" className="w-5 h-5" /></button>
            <div className="-mt-12 flex-1 flex flex-col min-h-0">{menu}</div>
          </div>
          <button aria-label="Cerrar menú" className="flex-1 bg-petroleo-900/50" onClick={() => setAbierto(false)} />
        </div>
      )}

      <main className={`flex-1 min-w-0 overflow-x-clip ${className}`}>{children}</main>
    </div>
  )
}

function Menu({ modulo, ruta, isAdmin, pendientes, cerrar, usuario, signOut }) {
  const enlace = (to, titulo, icono, { activo, extra, emblema, completo } = {}) => (
    <Link key={to} to={to} onClick={cerrar} aria-current={activo ? 'page' : undefined} title={completo}
      className={`group flex items-center gap-3 rounded-lg px-2.5 h-10 text-sm transition-colors ${activo
        ? 'bg-menta-500 text-petroleo-900 font-bold shadow-[0_2px_8px_-2px_rgb(0_215_156/0.5)]'
        : 'text-petroleo-100 font-medium hover:bg-white/[0.07] hover:text-white'}`}>
      {emblema ? <Emblema icono={icono} tamano="sm" variante="lateral" />
        : <Icono nombre={icono} className={`w-5 h-5 ${activo ? 'text-petroleo-900 [--duo:var(--color-menta-200)]' : 'text-petroleo-100 group-hover:text-white [--duo:rgb(0_215_156/0.28)]'}`} />}
      <span className="truncate flex-1">{titulo}</span>
      {extra}
    </Link>
  )
  const AYUDA = { solicitudes: 'solicitud(es) pendiente(s) de asignar', actas: 'acta(s) incompleta(s): por llenar o sin firma del cliente' }
  const contador = (clave) => pendientes[clave] > 0 && (
    <span className="min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-black grid place-items-center" title={`${pendientes[clave]} ${AYUDA[clave]}`}>{pendientes[clave]}</span>
  )
  const listaModulos = (
    <>
      <p className="px-2.5 pt-5 pb-2 text-[11px] font-bold uppercase tracking-wider text-petroleo-300">Módulos</p>
      <div className="flex flex-col gap-1">
        {MODULOS.filter((m) => !m.soloAdmin || isAdmin).map((m) => enlace(m.to, m.titulo, m.icono, {
          emblema: true, extra: m.pronto && <span className="text-[10px] text-petroleo-300">pronto</span>,
        }))}
      </div>
    </>
  )
  const pantallas = modulo ? [
    ...(modulo.inicio ? [{ to: modulo.to, titulo: 'Inicio', icono: 'resumen', end: true }] : []),
    ...modulo.pantallas.filter((p) => !p.soloAdmin || isAdmin),
  ] : []

  return (
    <nav className="flex flex-col h-full min-h-0">
      <Link to="/" onClick={cerrar} className="px-5 pt-5 pb-4 shrink-0"><img src="/rentandes-logo-blanco.png" alt="rentandes" className="h-8 w-auto" /></Link>
      <div className="px-3 flex-1 overflow-y-auto">
        {modulo ? (
          <>
            <Link to="/" onClick={cerrar} className="flex items-center gap-1 text-xs font-semibold text-petroleo-300 hover:text-white px-2.5 mb-3">
              <CaretLeft weight="bold" className="w-3.5 h-3.5" /> Menú principal
            </Link>
            <div className="flex items-center gap-3 px-2.5 pb-4 mb-2 border-b border-white/10">
              <Emblema icono={modulo.icono} variante="menta" />
              <div className="min-w-0">
                <p className="text-white font-bold leading-tight">{modulo.titulo}</p>
                {modulo.pronto && <p className="text-[11px] text-petroleo-300">En construcción</p>}
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              {pantallas.map((p) => enlace(p.to, p.corto ?? p.titulo, p.icono, { activo: pantallaActiva(p, ruta), completo: p.corto && p.titulo, extra: p.contador && contador(p.contador) }))}
            </div>
            {/* Administrador no tiene pantallas propias: se muestran los módulos para saltar a cualquiera */}
            {!pantallas.length && listaModulos}
          </>
        ) : (
          <>
            {enlace('/', 'Menú principal', 'resumen', { activo: ruta === '/' })}
            {listaModulos}
          </>
        )}
        {isAdmin && modulo?.id !== 'admin' && (
          <div className="mt-4 pt-4 border-t border-white/10">{enlace(ADMIN.to, ADMIN.titulo, ADMIN.icono, { activo: false })}</div>
        )}
      </div>
      <div className="mx-3 mb-3 mt-3 p-2.5 rounded-xl bg-petroleo-900/60 flex items-center gap-3 shrink-0">
        <span className="w-9 h-9 shrink-0 rounded-full bg-menta-500 text-petroleo-900 grid place-items-center font-extrabold text-sm" aria-hidden>
          {iniciales(usuario.nombre.includes(' ') ? usuario.nombre : usuario.correo.split('@')[0] || usuario.nombre || '?')}
        </span>
        <div className="min-w-0 flex-1 text-xs">
          <p className="text-white font-semibold truncate" title={usuario.correo}>{usuario.nombre || usuario.correo}</p>
          <p className="text-petroleo-300 truncate">{rolLabel(usuario.rol)}</p>
        </div>
        <button onClick={signOut} aria-label="Cerrar sesión" title="Cerrar sesión" className="w-8 h-8 grid place-items-center rounded-lg text-petroleo-100 hover:text-white hover:bg-white/10">
          <SignOut weight="bold" className="w-4 h-4" />
        </button>
      </div>
    </nav>
  )
}
