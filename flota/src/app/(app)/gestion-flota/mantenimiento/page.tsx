import { exigirUsuario } from '@/server/auth/sesion'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { listarMantenimientos, listarRepuestos } from '@/server/servicios/gestion-flota'
import { plano } from '@/lib/plano'
import { MantenimientoVista } from './vista'

export const metadata = { title: 'Gestión de mantenimiento' }

export default async function PaginaMantenimiento({ searchParams }: { searchParams: Promise<{ placa?: string }> }) {
  await exigirUsuario('admin')
  const [vehiculos, mantenimientos, repuestos] = await Promise.all([listarVehiculos(), listarMantenimientos(), listarRepuestos()])
  return <MantenimientoVista vehiculos={plano(vehiculos)} mantenimientos={plano(mantenimientos)} repuestos={plano(repuestos)} placaInicial={(await searchParams).placa ?? null} />
}
