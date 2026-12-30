import { exigirUsuario } from '@/server/auth/sesion'
import { listarCiudades, listarVehiculos } from '@/server/servicios/vehiculos'
import { listarActasActivas } from '@/server/servicios/actas'
import { plano } from '@/lib/plano'
import { FlotaVista } from './flota-vista'

export const metadata = { title: 'Flota · Sustitutos' }

export default async function PaginaFlota({ searchParams }: { searchParams: Promise<{ buscar?: string }> }) {
  const u = await exigirUsuario()
  const [vehiculos, ciudades, actas] = await Promise.all([listarVehiculos(), listarCiudades(), listarActasActivas()])
  return <FlotaVista vehiculos={plano(vehiculos)} ciudades={ciudades} actas={plano(actas)} esAdmin={u.rol === 'admin'} buscarInicial={(await searchParams).buscar ?? ''} />
}
