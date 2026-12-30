import { notFound, redirect } from 'next/navigation'
import { exigirUsuario } from '@/server/auth/sesion'
import { MODULOS, puedeVer } from '@/lib/navegacion'
import { EnConstruccion } from '@/components/comun/en-construccion'

type P = Promise<{ modulo: string; pantalla: string }>
const buscar = async (params: P) => {
  const { modulo, pantalla } = await params
  const m = MODULOS.find((x) => x.id === modulo)
  return { m, p: m?.pantallas.find((x) => x.href === `${m.href}/${pantalla}` && x.enConstruccion) }
}

export default async function PaginaPantalla({ params }: { params: P }) {
  const u = await exigirUsuario()
  const { m, p } = await buscar(params)
  if (!m || !p) notFound()
  if (!puedeVer(u.rol, m) || !puedeVer(u.rol, p)) redirect('/')
  return <EnConstruccion icono={p.icono} titulo={p.titulo} texto={p.texto} volver={{ href: m.href, etiqueta: `Volver a ${m.titulo}` }} />
}

export async function generateMetadata({ params }: { params: P }) {
  return { title: (await buscar(params)).p?.titulo ?? 'Pantalla' }
}
