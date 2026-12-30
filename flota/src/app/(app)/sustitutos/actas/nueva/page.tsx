import { exigirUsuario } from '@/server/auth/sesion'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { listarActasActivas, ultimosEstados } from '@/server/servicios/actas'
import { plano } from '@/lib/plano'
import { FormularioActa } from './formulario'

export const metadata = { title: 'Nueva acta' }

// ?placa=ABC123 la deja elegida; ?tipo=Recibido crea el recibido de la entrega abierta de esa placa.
export default async function PaginaNuevaActa({ searchParams }: { searchParams: Promise<{ placa?: string; tipo?: string }> }) {
  await exigirUsuario('admin', 'gestor')
  const sp = await searchParams
  const [vehiculos, actas, estados] = await Promise.all([listarVehiculos(), listarActasActivas(), ultimosEstados()])
  return <FormularioActa vehiculos={plano(vehiculos)} actas={plano(actas)} estados={estados}
    tipo={sp.tipo === 'Recibido' ? 'Recibido' : 'Entrega'} placaInicial={sp.placa?.toUpperCase() ?? null} />
}
