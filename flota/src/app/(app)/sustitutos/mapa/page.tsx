import { exigirUsuario } from '@/server/auth/sesion'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { MapaVista } from './vista'

export const metadata = { title: 'Mapa · Sustitutos' }

export default async function PaginaMapa() {
  await exigirUsuario()
  const v = await listarVehiculos()
  return <MapaVista vehiculos={v.map(({ placa, modelo, ciudad, estado, cliente, tipo_vehiculo }) => ({ placa, modelo, ciudad, estado, cliente, tipo_vehiculo }))} />
}
