import { exigirUsuario } from '@/server/auth/sesion'
import { listarActas } from '@/server/servicios/actas'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { plano } from '@/lib/plano'
import { ActasVista } from './vista'

export const metadata = { title: 'Actas · Sustitutos' }

export default async function PaginaActas({ searchParams }: { searchParams: Promise<{ ver?: string; enviar?: string }> }) {
  const u = await exigirUsuario()
  const sp = await searchParams
  const [actas, vehiculos] = await Promise.all([listarActas(), listarVehiculos()])
  return <ActasVista actas={plano(actas)} vehiculos={plano(vehiculos)} rol={u.rol} verId={sp.ver ?? null} abrirEnviar={sp.enviar === '1'} />
}
