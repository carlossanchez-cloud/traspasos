import { eq } from 'drizzle-orm'
import { exigirUsuario } from '@/server/auth/sesion'
import { db } from '@/server/db'
import { historial } from '@/server/db/schema'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { listarMantenimientos, listarRepuestos, paramTarifa } from '@/server/servicios/gestion-flota'
import { plano } from '@/lib/plano'
import { RentabilidadVista } from './vista'

export const metadata = { title: 'Rentabilidad por vehículo' }

export default async function PaginaRentabilidad() {
  await exigirUsuario('admin')
  const [vehiculos, prestamos, mantenimientos, repuestos, tarifa] = await Promise.all([
    listarVehiculos(), db.select().from(historial).where(eq(historial.tipo, 'Asignado')), listarMantenimientos(), listarRepuestos(), paramTarifa(),
  ])
  return <RentabilidadVista vehiculos={vehiculos.map((v) => ({ placa: v.placa, modelo: v.modelo, ciudad: v.ciudad, estado: v.estado }))}
    prestamos={plano(prestamos)} mantenimientos={plano(mantenimientos)} repuestos={plano(repuestos)} tarifaDia={tarifa.tarifa_dia} />
}
