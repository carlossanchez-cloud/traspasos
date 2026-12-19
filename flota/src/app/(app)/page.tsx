import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { exigirUsuario } from '@/server/auth/sesion'
import { MODULOS, puedeVer } from '@/lib/navegacion'
import { Icono } from '@/components/icono'
import { Etiqueta } from '@/components/ui/etiqueta'

export const metadata = { title: 'Menú principal' }

export default async function MenuPrincipal() {
  const u = await exigirUsuario()
  return (
    <>
      <div className="mb-6">
        <p className="text-sm font-semibold text-menta-700">Centro de gestión de activos</p>
        <h1 className="text-3xl font-extrabold text-petroleo-800">Hola{u.nombre ? `, ${u.nombre.split(' ')[0]}` : ''}</h1>
        <p className="text-tinta-suave mt-1">¿A qué módulo quieres entrar?</p>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {MODULOS.map((m) => {
          const permitido = puedeVer(u.rol, m)
          const cuerpo = (
            <>
              <div className={`size-12 rounded-xl grid place-items-center ${permitido ? 'bg-menta-50 text-menta-700 group-hover:bg-menta-500 group-hover:text-petroleo-900' : 'bg-fondo text-tinta-tenue'} transition-colors`}>
                <Icono nombre={m.icono} className="size-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-petroleo-800 flex items-center gap-2">
                {m.titulo}
                {permitido && <ArrowRight className="size-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />}
              </h2>
              <p className="text-sm text-tinta-suave mt-1 flex-1">{m.texto}</p>
              <div className="mt-4 flex gap-1.5 flex-wrap">
                {m.soloAdmin && <Etiqueta>Solo administradores</Etiqueta>}
                {m.enConstruccion && <Etiqueta tono="aviso">En construcción</Etiqueta>}
              </div>
            </>
          )
          const cls = 'group flex flex-col bg-superficie border border-borde rounded-tarjeta shadow-tarjeta p-5 min-h-52'
          return permitido
            ? <Link key={m.id} href={m.href} className={`${cls} hover:border-menta-500 hover:shadow-elevada transition-all`}>{cuerpo}</Link>
            : <div key={m.id} className={`${cls} opacity-60`} title="Solo para administradores">{cuerpo}</div>
        })}
      </div>
    </>
  )
}
