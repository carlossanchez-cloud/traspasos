import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { exigirUsuario } from '@/server/auth/sesion'
import { MODULOS, puedeVer } from '@/lib/navegacion'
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
          <Link key={p.href} href={p.href} className="group flex flex-col bg-superficie border border-borde rounded-tarjeta shadow-tarjeta p-5 hover:border-menta-500 hover:shadow-elevada transition-all">
            <div className="size-12 rounded-xl grid place-items-center bg-menta-50 text-menta-700 group-hover:bg-menta-500 group-hover:text-petroleo-900 transition-colors">
              <Icono nombre={p.icono} className="size-6" />
            </div>
            <p className="mt-4 font-bold text-lg text-petroleo-800">{p.titulo}</p>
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
