import { desc, eq } from 'drizzle-orm'
import { exigirUsuario } from '@/server/auth/sesion'
import { db } from '@/server/db'
import { historial } from '@/server/db/schema'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { paramKm } from '@/server/servicios/gestion-flota'
import { recobrosPorOrigen } from '@/server/servicios/recobros'
import { plano } from '@/lib/plano'
import { KmVista } from './vista'

export const metadata = { title: 'Cobro por kilometraje adicional' }

export default async function PaginaKm() {
  await exigirUsuario('admin')
  const [prestamos, vehiculos, param, recobros] = await Promise.all([
    db.select().from(historial).where(eq(historial.tipo, 'Asignado')).orderBy(desc(historial.fecha_inicio)),
    listarVehiculos(), paramKm(), recobrosPorOrigen('km_adicional'),
  ])
  return <KmVista prestamos={plano(prestamos)} kmActual={Object.fromEntries(vehiculos.map((v) => [v.placa, v.km_actual]))} param={param} recobros={recobros} />
}
