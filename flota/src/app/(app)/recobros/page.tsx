import { redirect } from 'next/navigation'
import { exigirUsuario } from '@/server/auth/sesion'
import { listarRecobros } from '@/server/servicios/recobros'
import { plano } from '@/lib/plano'
import { RecobrosVista } from './vista'

export const metadata = { title: 'Recobros' }

export default async function PaginaRecobros({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const u = await exigirUsuario()
  const { ver } = await searchParams
  if (ver) redirect(`/recobros/${ver}`)
  return <RecobrosVista recobros={plano(await listarRecobros())} puedeEditar={u.rol !== 'lector'} />
}
