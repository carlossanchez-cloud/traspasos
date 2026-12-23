import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LockSimple } from '@phosphor-icons/react'
import { useAuth } from '../lib/AuthProvider'
import { usePendientes } from '../lib/usePendientes'
import { supabase } from '../lib/supabaseClient'
import { useNombre } from '../lib/useNombre'
import { moduloPorId as modulo } from '../lib/navegacion'
import Marco from '../components/Marco'
import { Icono, Emblema } from '../components/Icono'
import { acomodar, leerUso, ordenarPorUso } from '../lib/usoModulos'
import amarok from '../assets/vehicles/fleet/amarok.png'
import maquinas from '../assets/menu/maquinas.webp'
import equipo from '../assets/menu/equipo.webp'
// Operaciones, Recobros y Administrador: fotos de Unsplash (licencia libre, uso comercial permitido).
import fotoOperaciones from '../assets/menu/operaciones.webp'
import fotoRecobros from '../assets/menu/recobros.webp'
import fotoAdmin from '../assets/menu/admin.webp'

// Pantalla de entrada después del login: cómo va cada módulo y acceso directo a sus pantallas.
// Gestión de flota es solo para administradores.
const n = (x) => new Intl.NumberFormat('es-CO').format(x)
const hoyISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })

// Cifras en vivo para las tarjetas. Si una consulta falla (p. ej. falta un paso SQL) esa cifra queda en null.
function useResumen() {
  const [r, setR] = useState(null)
  useEffect(() => {
    let vivo = true
    Promise.all([
      supabase.from('vehicles').select('estado, soat, rtm'),
      supabase.from('inv_ingresos').select('id', { count: 'exact', head: true }).eq('en_inventario', true),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('ciudades').select('nombre', { count: 'exact', head: true }),
    ]).then(([veh, inv, usu, ciu]) => {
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
        usuarios: usu.error ? null : usu.count ?? 0,
        ciudades: ciu.error ? null : ciu.count ?? 0,
      })
    })
    return () => { vivo = false }
  }, [])
  return r
}

export default function MenuPrincipal() {
  const { isAdmin } = useAuth()
  const pendientes = usePendientes(isAdmin)
  const r = useResumen()
  const [uso] = useState(leerUso)
  const { nombre } = useNombre()
  const hoy = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' })

  const paraHoy = [
    pendientes.solicitudes > 0 && { to: '/asignaciones', icono: 'asignaciones', texto: `${pendientes.solicitudes} ${pendientes.solicitudes === 1 ? 'solicitud por asignar' : 'solicitudes por asignar'}`, urgente: true },
    pendientes.actas > 0 && { to: '/actas', icono: 'actas', texto: `${pendientes.actas} ${pendientes.actas === 1 ? 'acta incompleta' : 'actas incompletas'}`, urgente: true },
    isAdmin && r?.documentosVencidos > 0 && { to: '/sustitutos', icono: 'documental', texto: `${r.documentosVencidos} ${r.documentosVencidos === 1 ? 'vehículo' : 'vehículos'} con SOAT o tecnomecánica vencidos` },
  ].filter(Boolean)

  const tarjetas = {
    sustitutos: { m: modulo('sustitutos'), foto: { src: amarok, recorte: true, ajuste: 'bottom-[4%] h-[84%] [mask-image:linear-gradient(to_bottom,black_72%,transparent_90%)]' }, cifra: r && <CifraFlota f={r.flota} /> },
    inventario: { m: modulo('inventario'), foto: { src: maquinas, recorte: true },
      cifra: r && r.enInventario != null && <Cifra n={r.enInventario} texto={r.enInventario === 1 ? 'activo en inventario' : 'activos en inventario'} /> },
    'gestion-flota': { m: modulo('gestion-flota'), foto: { src: equipo, recorte: true },
      cifra: r && <Cifra n={r.documentosVencidos} alerta={r.documentosVencidos > 0} texto={r.documentosVencidos === 1 ? 'vehículo con SOAT o tecnomecánica vencidos' : 'vehículos con SOAT o tecnomecánica vencidos'} /> },
    operaciones: { m: modulo('operaciones'), foto: { src: fotoOperaciones, pos: 'object-[72%_30%]' } },
    recobros: { m: modulo('recobros'), foto: { src: fotoRecobros, pos: 'object-[50%_45%]' } },
    admin: { m: modulo('admin'), foto: { src: fotoAdmin, pos: 'object-[50%_55%]' },
      cifra: r && r.usuarios != null && <Cifra n={r.usuarios} texto={`${r.usuarios === 1 ? 'usuario' : 'usuarios'} en ${n(r.ciudades ?? 0)} ${r.ciudades === 1 ? 'ciudad' : 'ciudades'}`} /> },
  }
  // Los módulos sin permiso van siempre al final.
  const visibles = Object.keys(tarjetas).filter((id) => id !== 'admin' || isAdmin)
  const permitidos = visibles.filter((id) => !tarjetas[id].m.soloAdmin || isAdmin)
  const filas = acomodar([...ordenarPorUso(permitidos, uso), ...visibles.filter((id) => !permitidos.includes(id))])

  return (
    <Marco fondo="bg-[#e8eeed]" className="px-4 py-6 sm:px-8 lg:py-8" pendientes={pendientes}>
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

          {/* Filas de una tarjeta grande y una pequeña, alternando el lado. Los módulos que más usa la persona van en
              las grandes y arriba (ver lib/usoModulos.js), así que el orden cambia con el uso. */}
          <div className="grid gap-6 lg:grid-cols-3">
            {filas.flat().map(({ id, tamano }) => <Modulo key={id} {...tarjetas[id]} tamano={tamano} isAdmin={isAdmin} pendientes={pendientes} />)}
          </div>
        </div>
    </Marco>
  )
}

// Una cifra grande con su explicación (la cifra en rojo si es una alerta).
function Cifra({ n: valor, texto, alerta }) {
  return (
    <p className="flex items-baseline gap-2">
      <span className={`text-3xl font-extrabold tabular-nums ${alerta ? 'text-red-600' : 'text-petroleo-800'}`}>{n(valor)}</span>
      <span className="text-sm text-slate-500 leading-snug">{texto}</span>
    </p>
  )
}

// Sustitutos: disponibles de la flota y la barra con los estados.
function CifraFlota({ f }) {
  const barras = [
    { n: f.disponibles, l: 'Disponibles', c: 'bg-menta-500' },
    { n: f.asignados, l: 'Asignados', c: 'bg-sky-500' },
    { n: f.enProceso, l: 'En proceso', c: 'bg-amber-400' },
    { n: f.taller, l: 'En taller', c: 'bg-red-500' },
  ]
  return (
    <div>
      <Cifra n={f.disponibles} texto={`de ${n(f.total)} vehículos listos para asignar`} />
      <div className="mt-2.5 flex h-1.5 rounded-full overflow-hidden bg-slate-100" role="img" aria-label={barras.map((b) => `${b.l}: ${b.n}`).join(', ')}>
        {barras.map((b) => b.n > 0 && <div key={b.l} className={b.c} style={{ width: `${(b.n / Math.max(1, f.total)) * 100}%` }} />)}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
        {barras.map((b) => <li key={b.l} className="flex items-center gap-1"><span className={`w-1.5 h-1.5 rounded-full ${b.c}`} />{b.l} <b className="text-slate-700 tabular-nums">{b.n}</b></li>)}
      </ul>
    </div>
  )
}

// Foto de la tarjeta. `recorte` = foto sin fondo sobre el panel petróleo de la marca; si no, foto completa con un
// velo petróleo abajo para que todas se vean de la misma familia.
function Foto({ src, recorte, pos = '', ajuste = 'bottom-0 h-[90%]', apagada, className = '' }) {
  return (
    <div className={`relative overflow-hidden isolate bg-petroleo-800 ${apagada ? 'grayscale opacity-60' : ''} ${className}`}>
      {recorte ? (
        <>
          <div aria-hidden className="absolute -z-10 inset-0 bg-[radial-gradient(80%_90%_at_80%_100%,rgb(0_215_156/0.30),transparent_65%),radial-gradient(70%_70%_at_0%_0%,rgb(18_80_75/0.95),transparent_70%)]" />
          <img src={src} alt="" aria-hidden className={`absolute inset-x-[4%] w-[92%] ${ajuste} object-contain object-bottom drop-shadow-[0_14px_16px_rgb(0_0_0/0.4)] group-hover:scale-[1.03] origin-bottom transition-transform duration-500`} />
        </>
      ) : (
        <>
          <img src={src} alt="" aria-hidden className={`absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ${pos}`} />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-petroleo-900/70 via-petroleo-800/15 to-petroleo-800/5" />
        </>
      )}
    </div>
  )
}

// Enlace al módulo en el título; si no tiene permiso, solo un bloque sin enlace. Su capa ::after cubre toda la
// tarjeta, así que un clic en cualquier parte abre el módulo; solo los accesos a cada pantalla (que van por
// encima, z-[2]) llevan a otro lado.
function Enlace({ bloqueado, to, className, children }) {
  return bloqueado
    ? <div className={className} title="Solo para administradores">{children}</div>
    : <Link to={to} className={`${className} outline-none after:absolute after:inset-0 after:z-[1] after:rounded-[20px] after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-menta-500`}>{children}</Link>
}

// Tarjeta de un módulo: foto, título, descripción, cifra en vivo y accesos. `tamano`: pequena (foto arriba),
// grande (2 de 3 columnas, foto a la derecha) o completa (fila entera). En celular todas van con la foto arriba.
// La foto y los accesos van por dentro del marco blanco de la tarjeta, para que se lea como un solo bloque.
const SPAN = { pequena: 'lg:col-span-1', grande: 'lg:col-span-2', completa: 'lg:col-span-3' }

function Modulo({ m, foto, cifra, isAdmin, pendientes = {}, tamano = 'pequena' }) {
  const bloqueado = m.soloAdmin && !isAdmin
  const ancho = tamano !== 'pequena'
  const pantallas = m.pantallas.filter((p) => !p.soloAdmin || isAdmin)
  return (
    <section className={`group relative ${SPAN[tamano]} flex flex-col ${ancho ? 'lg:flex-row-reverse' : ''} gap-2 p-2 rounded-[20px] border border-slate-300 bg-white transition-[box-shadow,border-color] ${bloqueado ? '' : 'shadow-tarjeta hover:shadow-elevada hover:border-menta-500/60'}`}>
      <div className={`shrink-0 ${ancho ? 'lg:w-[47%]' : ''}`}>
        <Foto {...foto} apagada={bloqueado} className={`rounded-xl ${ancho ? 'h-44 lg:h-full lg:min-h-80' : 'h-44'}`} />
      </div>
      <div className="flex-1 min-w-0 flex flex-col">
        <Enlace bloqueado={bloqueado} to={m.to} className={`block px-3 ${ancho ? 'lg:px-5 lg:pt-5' : ''}`}>
          <div className="flex items-start gap-3">
            <span className={`relative z-10 rounded-[14px] ring-4 ring-white -mt-8 ${ancho ? 'lg:mt-0 lg:ring-0' : ''}`}>
              <Emblema icono={m.icono} tamano={ancho ? 'lg' : 'md'} variante={bloqueado ? 'apagado' : 'petroleo'} />
            </span>
            <div className={`pt-2 ${ancho ? 'lg:pt-0.5' : ''}`}>
              <h2 className={`${ancho ? 'text-lg lg:text-2xl' : 'text-lg'} font-bold text-petroleo-800 flex items-center gap-1.5`}>
                {m.titulo}
                {bloqueado ? <LockSimple weight="bold" className="w-4 h-4 text-slate-400" />
                  : <ArrowRight weight="bold" className="w-4 h-4 text-menta-700 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition" />}
              </h2>
              {ancho && <p className="hidden lg:block text-sm text-slate-500">{m.texto}</p>}
            </div>
          </div>
        </Enlace>
        <div className={`px-3 pt-1.5 pb-3 ${ancho ? 'lg:px-5 lg:pt-6' : ''}`}>
          <p className={`text-sm text-slate-500 mb-3 ${ancho ? 'lg:hidden' : ''}`}>{m.texto}</p>
          {bloqueado ? <Etiqueta>Solo administradores</Etiqueta>
            : m.pronto ? <Etiqueta tono="ambar">En construcción</Etiqueta>
            : cifra || <div className="h-9 w-40 rounded-lg bg-slate-100 animate-pulse" />}
        </div>
        <nav aria-label={`Pantallas de ${m.titulo}`} className={`mt-auto rounded-xl bg-slate-50 px-2 py-2 flex flex-wrap gap-1 ${ancho ? 'lg:px-3' : ''}`}>
          {bloqueado ? <span className="px-2 h-8 flex items-center text-xs text-slate-400">Pide acceso a un administrador</span>
            : (pantallas.length ? pantallas : [{ to: m.to, titulo: 'Abrir módulo', icono: m.icono }]).map((p) => (
              <Link key={p.to} to={p.to} className="relative z-[2] inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white hover:text-petroleo-800 hover:shadow-sm transition">
                <Icono nombre={p.icono} className="w-4 h-4 text-petroleo-700" />
                {p.corto ?? p.titulo}
                {p.contador && pendientes[p.contador] > 0 && <span className="min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-black grid place-items-center">{pendientes[p.contador]}</span>}
              </Link>
            ))}
        </nav>
      </div>
    </section>
  )
}

function Etiqueta({ children, tono }) {
  return <span className={`inline-flex items-center h-7 px-2.5 rounded-full text-xs font-bold ${tono === 'ambar' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>{children}</span>
}
