import Link from 'next/link'
import { ArrowRight, ArrowUpRight, LockSimple } from '@phosphor-icons/react/dist/ssr'
import { exigirUsuario } from '@/server/auth/sesion'
import { resumenMenu, type ResumenMenu } from '@/server/servicios/menu'
import { ADMIN, MODULOS, puedeVer, type Modulo } from '@/lib/navegacion'
import { Icono } from '@/components/icono'
import { Emblema } from '@/components/emblema'
import { formatCOP } from '@/lib/dominio/inventario'
import { cn } from '@/lib/cn'
import type { Rol } from '@/server/db/schema'

export const metadata = { title: 'Menú principal' }

const n = (x: number) => new Intl.NumberFormat('es-CO').format(x)
const modulo = (id: string) => MODULOS.find((m) => m.id === id)!

export default async function MenuPrincipal() {
  const u = await exigirUsuario()
  const r = await resumenMenu()
  const hoy = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' })
  const esAdmin = u.rol === 'admin'

  // Lo que espera acción hoy (solo lo que esta persona puede resolver).
  const pendientes = [
    esAdmin && r.solicitudesPendientes > 0 && { href: '/sustitutos/asignaciones', icono: 'asignaciones', texto: `${r.solicitudesPendientes} ${r.solicitudesPendientes === 1 ? 'solicitud por asignar' : 'solicitudes por asignar'}`, urgente: true },
    r.actasSinFirma > 0 && { href: '/sustitutos/actas', icono: 'actas', texto: `${r.actasSinFirma} ${r.actasSinFirma === 1 ? 'acta' : 'actas'} sin firma del cliente` },
    r.inspeccionesSinFirma > 0 && { href: '/operaciones/inspecciones-activos-nuevos', icono: 'inspecciones', texto: `${r.inspeccionesSinFirma} ${r.inspeccionesSinFirma === 1 ? 'inspección' : 'inspecciones'} sin firma` },
    esAdmin && r.documentosVencidos > 0 && { href: '/gestion-flota/gestion-documental', icono: 'documental', texto: `${r.documentosVencidos} vehículos con SOAT o tecnomecánica vencidos` },
    esAdmin && r.mantenimientoVencido > 0 && { href: '/gestion-flota/mantenimiento', icono: 'mantenimiento', texto: `${r.mantenimientoVencido} con mantenimiento vencido` },
  ].filter(Boolean) as { href: string; icono: string; texto: string; urgente?: boolean }[]

  return (
    <div className="max-w-6xl">
      <header className="mb-6">
        <h1 className="text-3xl font-extrabold text-petroleo-800 text-balance">Hola{u.nombre ? `, ${u.nombre.split(' ')[0]}` : ''}</h1>
        <p className="text-tinta-suave mt-1 first-letter:uppercase">{hoy}</p>
      </header>

      {pendientes.length > 0 && (
        <section aria-label="Pendientes" className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-tinta mr-1">Para hoy</span>
          {pendientes.map((p) => (
            <Link key={p.href} href={p.href}
              className={cn('group inline-flex items-center gap-2 h-9 pl-2 pr-3 rounded-full border text-sm font-semibold transition-colors',
                p.urgente ? 'bg-red-50 border-red-200 text-red-800 hover:bg-red-100' : 'bg-superficie border-borde text-tinta hover:border-menta-500')}>
              <Icono nombre={p.icono} className={cn('size-5', p.urgente ? 'text-red-700 [--duo:var(--color-red-200)]' : 'text-petroleo-700')} />
              {p.texto}
              <ArrowRight weight="bold" className="size-3.5 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition" />
            </Link>
          ))}
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-3 lg:grid-rows-[auto_auto_auto]">
        <Sustitutos r={r} rol={u.rol} />
        <Tarjeta m={modulo('inventario')} rol={u.rol}
          cifra={<><b>{n(r.enInventario)}</b> {r.enInventario === 1 ? 'activo' : 'activos'} en inventario</>} />
        <Tarjeta m={modulo('gestion-flota')} rol={u.rol}
          cifra={r.documentosVencidos + r.mantenimientoVencido > 0
            ? <><b className="text-red-700">{n(r.documentosVencidos + r.mantenimientoVencido)}</b> alertas de documentos o mantenimiento</>
            : <>Sin alertas de documentos ni mantenimiento</>} />
        <Tarjeta m={modulo('operaciones')} rol={u.rol}
          cifra={r.inspeccionesSinFirma ? <><b>{n(r.inspeccionesSinFirma)}</b> {r.inspeccionesSinFirma === 1 ? 'inspección espera' : 'inspecciones esperan'} la firma del cliente</> : <>Todas las inspecciones están firmadas</>} />
        <Tarjeta m={modulo('recobros')} rol={u.rol}
          cifra={r.porCobrar.n ? <><b>{formatCOP(r.porCobrar.total)}</b> por cobrar en {r.porCobrar.n} {r.porCobrar.n === 1 ? 'informe' : 'informes'}</> : <>Nada pendiente por cobrar</>} />
        {esAdmin && (
          <Link href={ADMIN.href} className="group flex items-center gap-4 rounded-tarjeta border border-dashed border-borde-fuerte p-5 hover:border-menta-500 hover:bg-superficie transition-colors">
            <Emblema icono={ADMIN.icono} />
            <div className="flex-1 min-w-0">
              <p className="font-titulo font-bold text-petroleo-800">{ADMIN.titulo}</p>
              <p className="text-sm text-tinta-suave">Ciudades, usuarios y roles</p>
            </div>
            <ArrowUpRight weight="bold" className="size-5 text-tinta-tenue group-hover:text-menta-700 transition-colors" />
          </Link>
        )}
      </div>
    </div>
  )
}

// El módulo principal: panel grande con la flota en vivo y una camioneta real de la flota.
function Sustitutos({ r, rol }: { r: ResumenMenu; rol: Rol }) {
  const m = modulo('sustitutos')
  const f = r.flota
  const barras = [
    { n: f.disponibles, l: 'Disponibles', c: 'bg-menta-500' },
    { n: f.asignados, l: 'Asignados', c: 'bg-sky-400' },
    { n: f.enProceso, l: 'En proceso', c: 'bg-amber-400' },
    { n: f.taller, l: 'En taller', c: 'bg-red-400' },
  ]
  return (
    <section className="relative lg:col-span-2 lg:row-span-2 overflow-hidden rounded-tarjeta bg-petroleo-800 text-white shadow-elevada isolate">
      {/* luz de fondo y la camioneta */}
      <div aria-hidden className="absolute -z-10 inset-0 bg-[radial-gradient(90%_70%_at_100%_100%,rgb(0_215_156/0.28),transparent_60%),radial-gradient(60%_60%_at_0%_0%,rgb(18_80_75/0.9),transparent_70%)]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/vehicles/fleet/amarok.png" alt="" aria-hidden
        className="absolute -z-10 right-[-5%] bottom-[26%] w-[56%] max-w-[440px] drop-shadow-[0_24px_24px_rgb(0_0_0/0.45)] [mask-image:linear-gradient(to_bottom,black_66%,transparent_86%)] hidden sm:block" />
      <Link href={m.href} className="group block p-6 sm:p-7 pb-0">
        <div className="flex items-center gap-3">
          <Emblema icono={m.icono} tamano="lg" className="from-menta-500 to-menta-700 [&_svg]:text-petroleo-900 [&_svg]:[--duo:var(--color-menta-200)]" />
          <div>
            <h2 className="text-2xl font-extrabold leading-tight flex items-center gap-2">
              {m.titulo}
              <ArrowRight weight="bold" className="size-5 text-menta-400 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition" />
            </h2>
            <p className="text-sm text-petroleo-100">Vehículos sustitutos para los clientes</p>
          </div>
        </div>
        <p className="mt-7 flex items-baseline gap-2">
          <span className="font-titulo text-6xl font-extrabold tabular-nums text-menta-400">{f.disponibles}</span>
          <span className="text-petroleo-100">de <b className="text-white">{f.total}</b> vehículos<br className="sm:hidden" /> listos para asignar</span>
        </p>
        <div className="mt-5 max-w-sm sm:max-w-[46%]">
          <div className="flex h-2 rounded-full overflow-hidden bg-white/10" role="img" aria-label={barras.map((b) => `${b.l}: ${b.n}`).join(', ')}>
            {barras.map((b) => b.n > 0 && <div key={b.l} className={b.c} style={{ width: `${(b.n / Math.max(1, f.total)) * 100}%` }} />)}
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-petroleo-100">
            {barras.map((b) => <li key={b.l} className="flex items-center gap-1.5"><span className={cn('size-2 rounded-full', b.c)} />{b.l} <b className="text-white tabular-nums">{b.n}</b></li>)}
          </ul>
        </div>
      </Link>
      <nav aria-label="Pantallas de Sustitutos" className="mt-7 p-3 sm:p-4 bg-petroleo-900/60 backdrop-blur-sm border-t border-white/10 flex flex-wrap gap-1.5">
        {m.pantallas.filter((p) => puedeVer(rol, p)).map((p) => (
          <Link key={p.href} href={p.href} className="inline-flex items-center gap-2 h-9 px-3 rounded-lg text-sm font-semibold text-petroleo-50 hover:bg-white/10 hover:text-white transition-colors">
            <Icono nombre={p.icono} className="size-[18px] text-petroleo-100 [--duo:rgb(0_215_156/0.35)]" />
            {p.titulo}
            {p.contador === 'pendientes' && r.solicitudesPendientes > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-black grid place-items-center">{r.solicitudesPendientes}</span>}
          </Link>
        ))}
      </nav>
    </section>
  )
}

// Un módulo: emblema, cómo va (cifra en vivo) y acceso directo a sus pantallas.
function Tarjeta({ m, rol, cifra }: { m: Modulo; rol: Rol; cifra: React.ReactNode }) {
  const permitido = puedeVer(rol, m)
  const pantallas = m.pantallas.filter((p) => puedeVer(rol, p))
  if (!permitido) {
    return (
      <div className="flex items-start gap-4 rounded-tarjeta border border-borde bg-superficie/60 p-5 text-tinta-tenue" title="Solo para administradores">
        <Emblema icono={m.icono} className="grayscale opacity-50" />
        <div>
          <p className="font-titulo font-bold text-tinta-suave flex items-center gap-1.5">{m.titulo} <LockSimple weight="bold" className="size-4" /></p>
          <p className="text-sm">Solo para administradores</p>
        </div>
      </div>
    )
  }
  return (
    <section className="group/t flex flex-col rounded-tarjeta border border-borde bg-superficie shadow-tarjeta hover:shadow-elevada hover:border-menta-500/60 transition-[box-shadow,border-color]">
      <Link href={m.href} className="group flex items-start gap-4 p-5 pb-3">
        <Emblema icono={m.icono} />
        <div className="flex-1 min-w-0">
          <h2 className="font-titulo text-lg font-bold text-petroleo-800 flex items-center gap-1.5">
            {m.titulo}
            <ArrowRight weight="bold" className="size-4 text-menta-700 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition" />
          </h2>
          <p className="text-sm text-tinta-suave mt-0.5 [&_b]:text-petroleo-800 [&_b]:font-extrabold">{cifra}</p>
        </div>
      </Link>
      {pantallas.length > 1 && (
        <nav aria-label={`Pantallas de ${m.titulo}`} className="mt-auto px-3 pb-3 flex flex-wrap gap-1">
          {pantallas.map((p) => (
            <Link key={p.href} href={p.href} title={p.titulo}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold text-tinta-suave hover:bg-menta-50 hover:text-petroleo-800 transition-colors">
              <Icono nombre={p.icono} className="size-4 text-petroleo-700" />
              {corto(p.titulo)}
            </Link>
          ))}
        </nav>
      )}
    </section>
  )
}

// Nombres cortos para los accesos directos (el menú lateral muestra el nombre completo).
const corto = (t: string) => ({
  'Gestión de mantenimiento': 'Mantenimiento', 'Cobro por kilometraje adicional': 'Km adicional', 'Costos de repuestos': 'Repuestos',
  'Gestión documental': 'Documentos', 'Rentabilidad por vehículo': 'Rentabilidad', 'KPIs de flota': 'KPIs',
}[t] ?? t)
