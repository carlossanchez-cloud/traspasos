import { isNull } from 'drizzle-orm'
import { exigirUsuario } from '@/server/auth/sesion'
import { db } from '@/server/db'
import { actas, historial, solicitudes } from '@/server/db/schema'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { paramKm } from '@/server/servicios/gestion-flota'
import { plano } from '@/lib/plano'
import { KpisVista } from './vista'

export const metadata = { title: 'KPIs de flota' }

export default async function PaginaKpis() {
  await exigirUsuario('admin')
  const [vehiculos, prestamos, sols, actasActivas, param] = await Promise.all([
    listarVehiculos(), db.select().from(historial), db.select().from(solicitudes),
    db.select({ tipo: actas.tipo, bloqueada: actas.bloqueada, placa: actas.placa, id: actas.id, acta_entrega_id: actas.acta_entrega_id }).from(actas).where(isNull(actas.eliminada_en)), paramKm(),
  ])
  return <KpisVista vehiculos={plano(vehiculos)} historial={plano(prestamos)} solicitudes={plano(sols)} actas={actasActivas} param={param} />
}
