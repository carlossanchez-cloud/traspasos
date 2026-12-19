import { exigirUsuario } from '@/server/auth/sesion'
import { sugerenciasRecobro } from '@/server/servicios/recobros'
import { NuevoRecobro } from './formulario'

export const metadata = { title: 'Nuevo recobro' }

export default async function PaginaNuevoRecobro({ searchParams }: { searchParams: Promise<{ placa?: string; cliente?: string }> }) {
  const u = await exigirUsuario('admin', 'gestor')
  const { placa, cliente } = await searchParams
  return <NuevoRecobro sugerencias={await sugerenciasRecobro()} inicial={{ placa: placa ?? null, cliente: cliente ?? '', responsable: u.nombre ?? null }} />
}
