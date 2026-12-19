'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { ChevronLeft, LayoutGrid, LogOut, Menu, X } from 'lucide-react'
import { ADMIN, MODULOS, moduloDe, puedeVer } from '@/lib/navegacion'
import { Icono } from '@/components/icono'
import { cn } from '@/lib/cn'
import type { Rol } from '@/server/db/schema'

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

  const enlace = (href: string, titulo: string, icono: string, extra?: React.ReactNode) => (
    <Link key={href} href={href} onClick={() => setAbierto(false)}
      className={cn('flex items-center gap-3 rounded-control px-3 h-10 text-sm font-medium transition-colors',
        activo(href) ? 'bg-menta-500 text-petroleo-900 font-bold' : 'text-petroleo-100 hover:bg-white/8 hover:text-white')}>
      <Icono nombre={icono} className="size-4 shrink-0" />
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
            <Link href="/" onClick={() => setAbierto(false)} className="flex items-center gap-1 text-xs font-semibold text-petroleo-300 hover:text-white px-3 mb-1">
              <ChevronLeft className="size-3.5" /> Menú principal
            </Link>
            <p className="px-3 pt-2 pb-2 text-white font-titulo font-bold">{modulo.titulo}</p>
            <div className="flex flex-col gap-0.5">
              {modulo.pantallas.filter((p) => puedeVer(usuario.rol, p)).map((p) => enlace(p.href, p.titulo, p.icono,
                p.contador === 'pendientes' && pendientes > 0
                  ? <span className="min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-black grid place-items-center" title="Solicitudes pendientes de asignar">{pendientes}</span>
                  : p.enConstruccion ? <span className="text-[10px] text-petroleo-300">pronto</span> : null))}
            </div>
          </>
        ) : (
          <>
            {enlace('/', 'Menú principal', 'LayoutDashboard')}
            <p className="px-3 pt-4 pb-2 text-[11px] font-bold uppercase tracking-wide text-petroleo-300">Módulos</p>
            <div className="flex flex-col gap-0.5">
              {MODULOS.filter((m) => puedeVer(usuario.rol, m)).map((m) => enlace(m.href, m.titulo, m.icono))}
            </div>
          </>
        )}
        {usuario.rol === 'admin' && <div className="mt-4 pt-4 border-t border-white/10">{enlace(ADMIN.href, ADMIN.titulo, ADMIN.icono)}</div>}
      </div>
      <div className="px-5 py-4 border-t border-white/10 text-xs">
        <p className="text-white font-semibold truncate">{usuario.nombre ?? usuario.email}</p>
        <p className="text-petroleo-300 truncate">{ROL[usuario.rol]}</p>
        <form action={salir}>
          <button className="mt-2 flex items-center gap-1.5 text-petroleo-100 hover:text-white"><LogOut className="size-3.5" /> Cerrar sesión</button>
        </form>
      </div>
    </nav>
  )

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 bg-petroleo-800">{menu}</aside>
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 h-14 px-4 bg-petroleo-800 text-white">
        <button aria-label="Abrir menú" onClick={() => setAbierto(true)} className="p-1.5 -ml-1.5"><Menu className="size-6" /></button>
        <span className="font-titulo font-bold truncate">{modulo?.titulo ?? 'Flota Rentandes'}</span>
        <Link href="/" aria-label="Menú principal" className="p-1.5 -mr-1.5"><LayoutGrid className="size-5" /></Link>
      </header>
      {abierto && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-petroleo-900/50" onClick={() => setAbierto(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-petroleo-800 aparecer">
            <button aria-label="Cerrar menú" onClick={() => setAbierto(false)} className="absolute top-4 right-3 text-petroleo-100"><X className="size-5" /></button>
            {menu}
          </aside>
        </div>
      )}
      <main className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">{children}</main>
    </div>
  )
}
