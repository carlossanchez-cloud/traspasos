import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowRight, LockSimple, SignOut } from '@phosphor-icons/react'
import { useAuth } from '../lib/AuthProvider'
import { usePendientes } from '../lib/usePendientes'
import { supabase } from '../lib/supabaseClient'
import { rolLabel } from '../lib/roles'
import { Icono, Emblema } from '../components/Icono'
import amarok from '../assets/vehicles/fleet/amarok.png'
import maquinas from '../assets/menu/maquinas.webp'
import equipo from '../assets/menu/equipo.webp'
import { IlusOperaciones, IlusRecobros, IlusAdmin } from '../components/Ilustraciones'

// Pantalla de entrada después del login: cómo va cada módulo y acceso directo a sus pantallas.
// Gestión de flota es solo para administradores.
const MODULOS = [
  {
    id: 'sustitutos', to: '/sustitutos', titulo: 'Sustitutos', icono: 'flota',
    pantallas: [
      { to: '/sustitutos', titulo: 'Flota', icono: 'flota' },
      { to: '/mapa', titulo: 'Mapa', icono: 'mapa' },
      { to: '/solicitudes', titulo: 'Solicitar', icono: 'solicitar' },
      { to: '/asignaciones', titulo: 'Asignaciones', icono: 'asignaciones', soloAdmin: true, contador: true },
      { to: '/actas', titulo: 'Actas', icono: 'actas' },
      { to: '/informes', titulo: 'Informes', icono: 'informes' },
      { to: '/gastos', titulo: 'Gastos', icono: 'gastos' },
    ],
  },
  {
    id: 'inventario', to: '/inventario', titulo: 'Inventario', icono: 'inventario',
    pantallas: [
      { to: '/inventario', titulo: 'Resumen', icono: 'resumen' },
      { to: '/inventario/tecnico', titulo: 'Técnico', icono: 'tecnico' },
      { to: '/inventario/comercial', titulo: 'Comercial', icono: 'comercial' },
    ],
  },
  {
    id: 'gestion-flota', to: '/gestion-flota', titulo: 'Gestión de flota', icono: 'gestion-flota', soloAdmin: true,
    pantallas: [
      { to: '/gestion-flota/mantenimiento', titulo: 'Mantenimiento', icono: 'mantenimiento' },
      { to: '/gestion-flota/kilometraje-adicional', titulo: 'Km adicional', icono: 'kilometraje' },
      { to: '/gestion-flota/costos-repuestos', titulo: 'Repuestos', icono: 'repuestos' },
      { to: '/gestion-flota/gestion-documental', titulo: 'Documentos', icono: 'documental' },
      { to: '/gestion-flota/rentabilidad', titulo: 'Rentabilidad', icono: 'rentabilidad' },
      { to: '/gestion-flota/kpis', titulo: 'KPIs', icono: 'kpis' },
    ],
  },
  { id: 'operaciones', to: '/operaciones', titulo: 'Operaciones', icono: 'operaciones', texto: 'Inspecciones de activos nuevos', pronto: true, pantallas: [] },
  { id: 'recobros', to: '/recobros', titulo: 'Recobros', icono: 'recobros', texto: 'Informes de recobro a clientes', pronto: true, pantallas: [] },
]
const modulo = (id) => MODULOS.find((m) => m.id === id)
const ADMIN = { id: 'admin', to: '/admin', titulo: 'Administrador', icono: 'admin', texto: 'Ciudades, usuarios y roles', pantallas: [] }

const n = (x) => new Intl.NumberFormat('es-CO').format(x)
const hoyISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
const iniciales = (t) => t.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1)

// Cifras en vivo para las tarjetas. Si una consulta falla (p. ej. falta un paso SQL) esa cifra queda en null.
function useResumen() {
  const [r, setR] = useState(null)
  useEffect(() => {
    let vivo = true
    Promise.all([
      supabase.from('vehicles').select('estado, soat, rtm'),
      supabase.from('inv_ingresos').select('id', { count: 'exact', head: true }).eq('en_inventario', true),
    ]).then(([veh, inv]) => {
      if (!vivo) return
      const v = veh.data || []
      const hoy = hoyISO()
      setR({
        flota: {
          total: v.length,
          disponibles: v.filter((x) => x.estado === 'Disponible').length,
          asignados: v.filter((x) => x.estado === 'Asignado').length,
          enProceso: v.filter((x) => x.estado?.startsWith('En proceso')).length,
          taller: v.filter((x) => x.estado === 'Taller').length,
        },
        documentosVencidos: v.filter((x) => (x.soat && x.soat < hoy) || (x.rtm && x.rtm < hoy)).length,
        enInventario: inv.error ? null : inv.count ?? 0,
      })
    })
    return () => { vivo = false }
  }, [])
  return r
}

export default function MenuPrincipal() {
  const { session, profile, isAdmin, signOut } = useAuth()
  const pendientes = usePendientes(isAdmin)
  const r = useResumen()
  const meta = session?.user?.user_metadata || {}
  const correo = profile?.email || session?.user?.email || ''
  const nombre = meta.full_name || meta.name || capital(correo.split('@')[0].split('.')[0] || '')
  const hoy = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' })

  const paraHoy = [
    isAdmin && pendientes > 0 && { to: '/asignaciones', icono: 'asignaciones', texto: `${pendientes} ${pendientes === 1 ? 'solicitud por asignar' : 'solicitudes por asignar'}`, urgente: true },
    isAdmin && r?.documentosVencidos > 0 && { to: '/sustitutos', icono: 'documental', texto: `${r.documentosVencidos} ${r.documentosVencidos === 1 ? 'vehículo' : 'vehículos'} con SOAT o tecnomecánica vencidos` },
  ].filter(Boolean)

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Lateral nombre={nombre} correo={correo} rol={profile?.role} isAdmin={isAdmin} signOut={signOut} />

      {/* Celular: barra superior */}
      <header className="lg:hidden bg-petroleo-800 text-white px-4 py-3 flex items-center justify-between">
        <img src="/rentandes-logo-blanco.png" alt="rentandes" className="h-7 w-auto" />
        <button onClick={signOut} aria-label="Cerrar sesión" className="w-9 h-9 grid place-items-center rounded-lg text-petroleo-100 hover:bg-white/10"><SignOut weight="bold" className="w-5 h-5" /></button>
      </header>

      <main className="flex-1 min-w-0 px-4 py-6 sm:px-8 lg:py-8">
        <div className="max-w-6xl">
          <header className="mb-6">
            <h1 className="text-3xl font-extrabold text-petroleo-800 text-balance">Hola{nombre ? `, ${nombre.split(' ')[0]}` : ''}</h1>
            <p className="text-slate-500 mt-1 first-letter:uppercase">{hoy}</p>
          </header>

          {paraHoy.length > 0 && (
            <section aria-label="Pendientes" className="mb-6 flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-700 mr-1">Para hoy</span>
              {paraHoy.map((p) => (
                <Link key={p.texto} to={p.to}
                  className={`group inline-flex items-center gap-2 h-9 pl-2 pr-3 rounded-full border text-sm font-semibold transition-colors ${p.urgente ? 'bg-red-50 border-red-200 text-red-800 hover:bg-red-100' : 'bg-white border-slate-200 text-slate-700 hover:border-menta-500'}`}>
                  <Icono nombre={p.icono} className={`w-5 h-5 ${p.urgente ? 'text-red-700 [--duo:var(--color-red-200)]' : 'text-petroleo-700'}`} />
                  {p.texto}
                  <ArrowRight weight="bold" className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition" />
                </Link>
              ))}
            </section>
          )}

          {/* 3 filas que se equilibran en 6 columnas: 4+2, 2+4, 3+3 */}
          <div className="grid gap-4 lg:grid-cols-6">
            <Sustitutos r={r} isAdmin={isAdmin} pendientes={pendientes} />
            <Inventario r={r} />
            <Ilustrada m={modulo('operaciones')} Ilus={IlusOperaciones} className="lg:col-span-2" />
            <GestionFlota r={r} isAdmin={isAdmin} />
            <Ilustrada m={modulo('recobros')} Ilus={IlusRecobros} horizontal className={isAdmin ? 'lg:col-span-3' : 'lg:col-span-6'} />
            {isAdmin && <Ilustrada m={ADMIN} Ilus={IlusAdmin} horizontal className="lg:col-span-3" />}
          </div>
        </div>
      </main>
    </div>
  )
}

// Menú lateral (computador): logo, módulos con su emblema, Administrador y la persona que entró.
function Lateral({ nombre, correo, rol, isAdmin, signOut }) {
  const enlace = ({ isActive }) => `group flex items-center gap-3 rounded-lg px-2.5 h-10 text-sm transition-colors ${isActive
    ? 'bg-menta-500 text-petroleo-900 font-bold shadow-[0_2px_8px_-2px_rgb(0_215_156/0.5)]'
    : 'text-petroleo-100 font-medium hover:bg-white/[0.07] hover:text-white'}`
  return (
    <nav className="hidden lg:flex flex-col w-60 shrink-0 bg-petroleo-800 sticky top-0 h-screen">
      <Link to="/" className="px-5 pt-5 pb-4"><img src="/rentandes-logo-blanco.png" alt="rentandes" className="h-8 w-auto" /></Link>
      <div className="px-3 flex-1 overflow-y-auto">
        <NavLink to="/" end className={enlace}>
          {({ isActive }) => <><Icono nombre="resumen" className={`w-5 h-5 ${isActive ? 'text-petroleo-900 [--duo:var(--color-menta-200)]' : ''}`} /> Menú principal</>}
        </NavLink>
        <p className="px-2.5 pt-5 pb-2 text-[11px] font-bold uppercase tracking-wider text-petroleo-300">Módulos</p>
        <div className="flex flex-col gap-1">
          {MODULOS.filter((m) => !m.soloAdmin || isAdmin).map((m) => (
            <NavLink key={m.id} to={m.to} className={enlace}>
              <Emblema icono={m.icono} tamano="sm" variante="lateral" />
              <span className="truncate flex-1">{m.titulo}</span>
              {m.pronto && <span className="text-[10px] text-petroleo-300">pronto</span>}
            </NavLink>
          ))}
        </div>
        {isAdmin && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <NavLink to="/admin" className={enlace}><Icono nombre="admin" className="w-5 h-5 text-petroleo-100 [--duo:rgb(0_215_156/0.28)]" /> Administrador</NavLink>
          </div>
        )}
      </div>
      <div className="mx-3 mb-3 p-2.5 rounded-xl bg-petroleo-900/60 flex items-center gap-3">
        <span className="w-9 h-9 shrink-0 rounded-full bg-menta-500 text-petroleo-900 grid place-items-center font-extrabold text-sm" aria-hidden>
          {iniciales(nombre.includes(' ') ? nombre : correo.split('@')[0] || nombre || '?')}
        </span>
        <div className="min-w-0 flex-1 text-xs">
          <p className="text-white font-semibold truncate" title={correo}>{nombre || correo}</p>
          <p className="text-petroleo-300 truncate">{rolLabel(rol)}</p>
        </div>
        <button onClick={signOut} aria-label="Cerrar sesión" title="Cerrar sesión" className="w-8 h-8 grid place-items-center rounded-lg text-petroleo-100 hover:text-white hover:bg-white/10">
          <SignOut weight="bold" className="w-4 h-4" />
        </button>
      </div>
    </nav>
  )
}

// Fondo de los paneles oscuros: petróleo con una luz menta abajo a la derecha.
const LUZ = 'absolute -z-10 inset-0 bg-[radial-gradient(90%_70%_at_100%_100%,rgb(0_215_156/0.28),transparent_60%),radial-gradient(60%_60%_at_0%_0%,rgb(18_80_75/0.9),transparent_70%)]'

function Pantallas({ m, isAdmin, pendientes = 0, compacto }) {
  return (
    <nav aria-label={`Pantallas de ${m.titulo}`} className={`${compacto ? 'p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-1' : 'p-3 sm:p-4 flex flex-wrap gap-1.5'} bg-petroleo-900/60 backdrop-blur-sm border-t border-white/10`}>
      {m.pantallas.filter((p) => !p.soloAdmin || isAdmin).map((p) => (
        <Link key={p.to} to={p.to} className={`inline-flex items-center ${compacto ? 'gap-1.5 px-2 text-[13px]' : 'gap-2 px-3 text-sm'} h-9 rounded-lg font-semibold text-petroleo-50 hover:bg-white/10 hover:text-white transition-colors`}>
          <Icono nombre={p.icono} className="w-[18px] h-[18px] text-petroleo-100 [--duo:rgb(0_215_156/0.35)]" />
          {p.titulo}
          {p.contador && pendientes > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-black grid place-items-center">{pendientes}</span>}
        </Link>
      ))}
    </nav>
  )
}

function Encabezado({ m, texto, grande }) {
  return (
    <div className="flex items-center gap-3">
      <Emblema icono={m.icono} tamano={grande ? 'lg' : 'md'} variante="menta" />
      <div>
        <h2 className={`${grande ? 'text-2xl' : 'text-xl'} font-extrabold leading-tight flex items-center gap-2`}>
          {m.titulo}
          <ArrowRight weight="bold" className="w-5 h-5 text-menta-400 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition" />
        </h2>
        <p className="text-sm text-petroleo-100">{texto}</p>
      </div>
    </div>
  )
}

// El módulo principal: panel grande con la flota en vivo y una camioneta real de la flota.
function Sustitutos({ r, isAdmin, pendientes }) {
  const m = modulo('sustitutos')
  const f = r?.flota || { total: 0, disponibles: 0, asignados: 0, enProceso: 0, taller: 0 }
  const barras = [
    { n: f.disponibles, l: 'Disponibles', c: 'bg-menta-500' },
    { n: f.asignados, l: 'Asignados', c: 'bg-sky-400' },
    { n: f.enProceso, l: 'En proceso', c: 'bg-amber-400' },
    { n: f.taller, l: 'En taller', c: 'bg-red-400' },
  ]
  return (
    <section className="relative lg:col-span-4 flex flex-col overflow-hidden rounded-2xl bg-petroleo-800 text-white shadow-elevada isolate">
      <div aria-hidden className={LUZ} />
      <img src={amarok} alt="" aria-hidden
        className="absolute -z-10 right-[-5%] bottom-[26%] w-[56%] max-w-[440px] drop-shadow-[0_24px_24px_rgb(0_0_0/0.45)] [mask-image:linear-gradient(to_bottom,black_66%,transparent_86%)] hidden sm:block" />
      <Link to={m.to} className="group block p-6 sm:p-7 flex-1">
        <Encabezado m={m} texto="Vehículos sustitutos para los clientes" grande />
        <p className="mt-7 flex items-baseline gap-2">
          <span className="text-6xl font-extrabold tabular-nums text-menta-400">{r ? f.disponibles : '–'}</span>
          <span className="text-petroleo-100">de <b className="text-white">{r ? f.total : '–'}</b> vehículos<br className="sm:hidden" /> listos para asignar</span>
        </p>
        <div className="mt-5 max-w-sm sm:max-w-[46%]">
          <div className="flex h-2 rounded-full overflow-hidden bg-white/10" role="img" aria-label={barras.map((b) => `${b.l}: ${b.n}`).join(', ')}>
            {barras.map((b) => b.n > 0 && <div key={b.l} className={b.c} style={{ width: `${(b.n / Math.max(1, f.total)) * 100}%` }} />)}
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-petroleo-100">
            {barras.map((b) => <li key={b.l} className="flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${b.c}`} />{b.l} <b className="text-white tabular-nums">{b.n}</b></li>)}
          </ul>
        </div>
      </Link>
      <Pantallas m={m} isAdmin={isAdmin} pendientes={pendientes} />
    </section>
  )
}

// Inventario: mismo estilo que Sustitutos (panel oscuro con foto), con la maquinaria que se recupera.
function Inventario({ r }) {
  const m = modulo('inventario')
  const cifra = r?.enInventario
  return (
    <section className="relative lg:col-span-2 flex flex-col overflow-hidden rounded-2xl bg-petroleo-800 text-white shadow-elevada isolate">
      <div aria-hidden className={LUZ} />
      <Link to={m.to} className="group flex flex-col pt-5 px-5 flex-1">
        <Encabezado m={m} texto="Activos recuperados" />
        <p className="mt-4 flex items-baseline gap-2">
          <span className="text-5xl font-extrabold tabular-nums text-menta-400">{cifra == null ? '–' : n(cifra)}</span>
          <span className="text-sm text-petroleo-100">{cifra === 1 ? 'activo' : 'activos'}<br />en inventario</span>
        </p>
        <img src={maquinas} alt="" aria-hidden
          className="block ml-auto -mr-7 mt-auto pt-2 w-[88%] max-w-[360px] drop-shadow-[0_16px_18px_rgb(0_0_0/0.45)] [mask-image:linear-gradient(to_bottom,black_72%,transparent_96%)]" />
      </Link>
      <Pantallas m={m} compacto />
    </section>
  )
}

// Gestión de flota: panel oscuro ancho con el equipo de Rentandes y la maquinaria. Solo administradores.
function GestionFlota({ r, isAdmin }) {
  const m = modulo('gestion-flota')
  const vencidos = r?.documentosVencidos
  if (!isAdmin) {
    return (
      <section className="relative lg:col-span-4 flex items-center gap-4 overflow-hidden rounded-2xl bg-petroleo-800/80 text-petroleo-100 p-6 isolate min-h-40" title="Solo para administradores">
        <img src={equipo} alt="" aria-hidden className="absolute -z-10 right-0 bottom-0 h-[115%] opacity-25 grayscale hidden sm:block" />
        <Emblema icono={m.icono} variante="lateral" />
        <div>
          <p className="font-bold text-white flex items-center gap-1.5">{m.titulo} <LockSimple weight="bold" className="w-4 h-4" /></p>
          <p className="text-sm">Solo para administradores</p>
        </div>
      </section>
    )
  }
  return (
    <section className="relative lg:col-span-4 flex flex-col overflow-hidden rounded-2xl bg-petroleo-800 text-white shadow-elevada isolate">
      <div aria-hidden className={LUZ} />
      <img src={equipo} alt="" aria-hidden
        className="absolute -z-10 right-[-1%] bottom-[104px] w-[47%] max-w-[370px] drop-shadow-[0_20px_22px_rgb(0_0_0/0.45)] [mask-image:linear-gradient(to_bottom,black_80%,transparent_98%)] hidden sm:block" />
      <Link to={m.to} className="group block p-6 flex-1 sm:pr-[50%] sm:min-h-60">
        <Encabezado m={m} texto="Mantenimiento, documentos y costos" />
        <p className="mt-6 flex items-baseline gap-2">
          <span className={`text-5xl font-extrabold tabular-nums ${vencidos ? 'text-red-400' : 'text-menta-400'}`}>{vencidos == null ? '–' : n(vencidos)}</span>
          <span className="text-sm text-petroleo-100">{vencidos === 1 ? 'vehículo' : 'vehículos'} con SOAT<br />o tecnomecánica vencidos</span>
        </p>
        <img src={equipo} alt="" aria-hidden className="sm:hidden block w-full mt-4 -mb-6 [mask-image:linear-gradient(to_bottom,black_80%,transparent_98%)]" />
      </Link>
      <Pantallas m={m} compacto />
    </section>
  )
}

// Tarjeta clara con ilustración: Operaciones, Recobros y Administrador. `horizontal` = ilustración a la derecha.
function Ilustrada({ m, Ilus, horizontal, className = '' }) {
  return (
    <Link to={m.to}
      className={`group relative overflow-hidden isolate rounded-2xl border border-slate-200 bg-white shadow-tarjeta hover:shadow-elevada hover:border-menta-500/60 transition-[box-shadow,border-color] flex ${horizontal ? 'flex-row items-center' : 'flex-col'} ${className}`}>
      <div aria-hidden className="absolute -z-10 inset-0 bg-[radial-gradient(70%_80%_at_100%_100%,rgb(0_215_156/0.12),transparent_70%)]" />
      <div className={`p-5 ${horizontal ? 'flex-1 min-w-0' : ''}`}>
        <div className="flex items-center gap-3">
          <Emblema icono={m.icono} />
          <h2 className="text-lg font-bold text-petroleo-800 flex items-center gap-1.5">
            {m.titulo}
            <ArrowRight weight="bold" className="w-4 h-4 text-menta-700 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition" />
          </h2>
        </div>
        <p className="text-sm text-slate-500 mt-3">{m.texto}</p>
        {m.pronto && <span className="inline-block mt-3 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">En construcción</span>}
      </div>
      <Ilus className={horizontal ? 'w-[46%] max-w-56 shrink-0 mr-3 my-2 group-hover:scale-[1.03] transition-transform' : 'mt-auto w-full max-w-80 self-center px-2 pb-2 group-hover:scale-[1.03] transition-transform'} />
    </Link>
  )
}
