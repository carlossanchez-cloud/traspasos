import { exigirUsuario } from '@/server/auth/sesion'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { GastosVista } from './vista'

export const metadata = { title: 'Gastos · Sustitutos' }

export default async function PaginaGastos() {
  await exigirUsuario()
  const vehiculos = (await listarVehiculos()).map((v) => ({ placa: v.placa, modelo: v.modelo, estado: v.estado, ciudad: v.ciudad }))
  return <GastosVista vehiculos={vehiculos} />
}
