import { notFound } from 'next/navigation'
import { exigirUsuario } from '@/server/auth/sesion'
import { historialDe, vehiculoPorId } from '@/server/servicios/vehiculos'
import { actasDePlaca, estadosDe } from '@/server/servicios/actas'
import { EstadoActual } from '@/components/vehiculos/estado-actual'
import { plano } from '@/lib/plano'
import { FichaVista } from './vista'

export default async function PaginaFicha({ params }: { params: Promise<{ id: string }> }) {
  const u = await exigirUsuario()
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const v = await vehiculoPorId(id)
  if (!v) notFound()
  const esAdmin = u.rol === 'admin'
  const [historial, actas, estados] = await Promise.all([historialDe(v.placa), actasDePlaca(v.placa), esAdmin ? estadosDe(v.placa) : []])
  return <FichaVista v={plano(v)} historial={plano(historial)} actas={plano(actas)} esAdmin={esAdmin}
    estadoActual={esAdmin ? <EstadoActual v={plano(v)} versiones={plano(estados)} actas={plano(actas)} /> : null} />
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const v = await vehiculoPorId((await params).id).catch(() => null)
  return { title: v ? `${v.placa} · Ficha` : 'Ficha' }
}
