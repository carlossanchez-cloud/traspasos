import { exigirUsuario } from '@/server/auth/sesion'
import { listarSolicitudes } from '@/server/servicios/solicitudes'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { plano } from '@/lib/plano'
import { AsignacionesVista } from './vista'

export const metadata = { title: 'Asignaciones' }

export default async function PaginaAsignaciones() {
  await exigirUsuario('admin')
  const [solicitudes, vehiculos] = await Promise.all([listarSolicitudes(), listarVehiculos()])
  return <AsignacionesVista solicitudes={plano(solicitudes)} vehiculos={plano(vehiculos)} />
}
