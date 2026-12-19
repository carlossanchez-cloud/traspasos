import { notFound } from 'next/navigation'
import { exigirUsuario } from '@/server/auth/sesion'
import { historialDe, vehiculoPorId } from '@/server/servicios/vehiculos'
import { actasDePlaca } from '@/server/servicios/actas'
import { plano } from '@/lib/plano'
import { FichaVista } from './vista'

export default async function PaginaFicha({ params }: { params: Promise<{ id: string }> }) {
  const u = await exigirUsuario()
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const v = await vehiculoPorId(id)
  if (!v) notFound()
  const [historial, actas] = await Promise.all([historialDe(v.placa), actasDePlaca(v.placa)])
  return <FichaVista v={plano(v)} historial={plano(historial)} actas={plano(actas)} esAdmin={u.rol === 'admin'} />
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const v = await vehiculoPorId((await params).id).catch(() => null)
  return { title: v ? `${v.placa} · Ficha` : 'Ficha' }
}
