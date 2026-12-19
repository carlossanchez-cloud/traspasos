import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { exigirUsuario } from '@/server/auth/sesion'
import { MODULOS, puedeVer } from '@/lib/navegacion'
import { ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { Icono } from '@/components/icono'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Encabezado } from '@/components/ui/varios'
import { EnConstruccion } from '@/components/comun/en-construccion'

// Módulos del menú principal que todavía no se construyen (Gestión de flota, Operaciones, Recobros): portada con
// una tarjeta por pantalla, o el aviso de "en construcción" si el módulo no tiene pantallas.
const buscar = async (params: Promise<{ modulo: string }>) => { const { modulo } = await params; return MODULOS.find((m) => m.id === modulo) }

export default async function PaginaModulo({ params }: { params: Promise<{ modulo: string }> }) {
  const u = await exigirUsuario()
  const m = await buscar(params)
  if (!m) notFound()
  if (!puedeVer(u.rol, m)) redirect('/')
  if (!m.pantallas.length) return <EnConstruccion icono={m.icono} titulo={m.titulo} texto={m.texto} volver={{ href: '/', etiqueta: 'Volver al menú principal' }} />
  return (
    <div className="max-w-6xl">
      <Encabezado titulo={m.titulo} descripcion={m.texto} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {m.pantallas.map((p) => (
          <Link key={p.href} href={p.href} className="group flex flex-col bg-superficie border border-borde rounded-tarjeta shadow-tarjeta p-5 hover:border-menta-500/60 hover:shadow-elevada transition-[box-shadow,border-color]">
            <Icono nombre={p.icono} className="size-10 text-petroleo-700 [--duo:var(--color-menta-200)] group-hover:[--duo:var(--color-menta-400)] transition-colors" />
            <p className="mt-4 font-titulo font-bold text-lg text-petroleo-800 flex items-center gap-1.5">{p.titulo}
              <ArrowRight weight="bold" className="size-4 text-menta-700 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition" /></p>
            <p className="text-sm text-tinta-suave mt-1 flex-1">{p.texto}</p>
            {p.enConstruccion && <Etiqueta tono="aviso" className="mt-4 self-start">En construcción</Etiqueta>}
          </Link>
        ))}
      </div>
    </div>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ modulo: string }> }) {
  return { title: (await buscar(params))?.titulo ?? 'Módulo' }
}
