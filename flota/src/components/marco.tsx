'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { CaretLeft, List, SignOut, SquaresFour, X } from '@phosphor-icons/react'
import { ADMIN, MODULOS, moduloDe, puedeVer } from '@/lib/navegacion'
import { Icono } from '@/components/icono'
import { Emblema } from '@/components/emblema'
import { cn } from '@/lib/cn'
import type { Rol } from '@/server/db/schema'

const iniciales = (t: string) => t.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
const ROL: Record<Rol, string> = { admin: 'Administrador general', gestor: 'Gestor', lector: 'Lector' }

// Marco de la app: menu lateral fijo en computador (petroleo, con el modulo actual y sus pantallas) y barra superior
// con menu desplegable en celular.
export function Marco({ usuario, pendientes, salir, children }: {
  usuario: { email: string; nombre: string | null; rol: Rol }; pendientes: number; salir: () => Promise<void>; children: React.ReactNode
}) {
  const path = usePathname()
  const [abierto, setAbierto] = useState(false)
  const modulo = moduloDe(path)
  const activo = (href: string) => path === href || (href !== modulo?.href && path.startsWith(href + '/'))

  const enlace = (href: string, titulo: string, icono: string, extra?: React.ReactNode, emblema?: boolean) => (
    <Link key={href} href={href} onClick={() => setAbierto(false)} aria-current={activo(href) ? 'page' : undefined}
      className={cn('group flex items-center gap-3 rounded-lg px-2.5 h-10 text-sm transition-colors',
        activo(href) ? 'bg-menta-500 text-petroleo-900 font-bold shadow-[0_2px_8px_-2px_rgb(0_215_156/0.5)]' : 'text-petroleo-100 font-medium hover:bg-white/[0.07] hover:text-white')}>
      {emblema ? <Emblema icono={icono} tamano="sm" className="from-petroleo-300/70 to-petroleo-700 ring-1 ring-white/15" />
        : <Icono nombre={icono} className={cn('size-5', activo(href) ? 'text-petroleo-900 [--duo:var(--color-menta-200)]' : 'text-petroleo-100 group-hover:text-white [--duo:rgb(0_215_156/0.28)]')} />}
      <span className="truncate flex-1">{titulo}</span>
      {extra}
    </Link>
  )

  const menu = (
    <nav className="flex flex-col h-full">
      <Link href="/" className="flex items-center gap-3 px-5 pt-5 pb-4" onClick={() => setAbierto(false)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rentandes-logo-blanco.png" alt="rentandes" className="h-8 w-auto" />
      </Link>
      <div className="px-3 flex-1 overflow-y-auto">
        {modulo ? (
          <>
            <Link href="/" onClick={() => setAbierto(false)} className="flex items-center gap-1 text-xs font-semibold text-petroleo-300 hover:text-white px-2.5 mb-3">
              <CaretLeft weight="bold" className="size-3.5" /> Menú principal
            </Link>
            <div className="flex items-center gap-3 px-2.5 pb-4 mb-2 border-b border-white/10">
              <Emblema icono={modulo.icono} className="from-menta-500 to-menta-700 [&_svg]:text-petroleo-900 [&_svg]:[--duo:var(--color-menta-200)]" />
              <p className="text-white font-titulo font-bold leading-tight">{modulo.titulo}</p>
            </div>
            <div className="flex flex-col gap-0.5">
              {modulo.pantallas.filter((p) => puedeVer(usuario.rol, p)).map((p) => enlace(p.href, p.titulo, p.icono,
                p.contador === 'pendientes' && pendientes > 0
                  ? <span className="min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-black grid place-items-center" title="Solicitudes pendientes de asignar">{pendientes}</span>
                  : p.enConstruccion ? <span className="text-[10px] text-petroleo-300">pronto</span> : null))}
            </div>
          </>
        ) : (
          <>
            {enlace('/', 'Menú principal', 'resumen')}
            <p className="px-2.5 pt-5 pb-2 text-[11px] font-bold uppercase tracking-wider text-petroleo-300">Módulos</p>
            <div className="flex flex-col gap-1">
              {MODULOS.filter((m) => puedeVer(usuario.rol, m)).map((m) => enlace(m.href, m.titulo, m.icono, undefined, true))}
            </div>
          </>
        )}
        {usuario.rol === 'admin' && <div className="mt-4 pt-4 border-t border-white/10">{enlace(ADMIN.href, ADMIN.titulo, ADMIN.icono)}</div>}
      </div>
      <div className="mx-3 mb-3 p-2.5 rounded-xl bg-petroleo-900/60 flex items-center gap-3">
        <span className="size-9 shrink-0 rounded-full bg-menta-500 text-petroleo-900 grid place-items-center font-titulo font-extrabold text-sm" aria-hidden>
          {iniciales(usuario.nombre ?? usuario.email)}
        </span>
        <div className="min-w-0 flex-1 text-xs">
          <p className="text-white font-semibold truncate">{usuario.nombre ?? usuario.email}</p>
          <p className="text-petroleo-300 truncate">{ROL[usuario.rol]}</p>
        </div>
        <form action={salir}>
          <button aria-label="Cerrar sesión" title="Cerrar sesión" className="size-8 grid place-items-center rounded-lg text-petroleo-100 hover:text-white hover:bg-white/10"><SignOut weight="bold" className="size-4" /></button>
        </form>
      </div>
    </nav>
  )

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 bg-petroleo-800 bg-[radial-gradient(120%_40%_at_0%_100%,rgb(0_215_156/0.10),transparent_70%)]">{menu}</aside>
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 h-14 px-4 bg-petroleo-800 text-white">
        <button aria-label="Abrir menú" onClick={() => setAbierto(true)} className="p-1.5 -ml-1.5"><List weight="bold" className="size-6" /></button>
        <span className="font-titulo font-bold truncate">{modulo?.titulo ?? 'Flota Rentandes'}</span>
        <Link href="/" aria-label="Menú principal" className="p-1.5 -mr-1.5"><SquaresFour weight="duotone" className="size-6" /></Link>
      </header>
      {abierto && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-petroleo-900/50" onClick={() => setAbierto(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-petroleo-800 aparecer">
            <button aria-label="Cerrar menú" onClick={() => setAbierto(false)} className="absolute top-4 right-3 text-petroleo-100"><X weight="bold" className="size-5" /></button>
            {menu}
          </aside>
        </div>
      )}
      <main className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">{children}</main>
    </div>
  )
}
