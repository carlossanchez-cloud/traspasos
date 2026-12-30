import { exigirUsuario } from '@/server/auth/sesion'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { listarRepuestos } from '@/server/servicios/gestion-flota'
import { plano } from '@/lib/plano'
import { RepuestosVista } from './vista'

export const metadata = { title: 'Costos de repuestos' }

export default async function PaginaRepuestos() {
  await exigirUsuario('admin')
  const [repuestos, vehiculos] = await Promise.all([listarRepuestos(), listarVehiculos()])
  return <RepuestosVista repuestos={plano(repuestos)} vehiculos={vehiculos.map((v) => ({ placa: v.placa, modelo: v.modelo }))} />
}
