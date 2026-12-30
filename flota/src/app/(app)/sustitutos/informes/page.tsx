import { desc } from 'drizzle-orm'
import { exigirUsuario } from '@/server/auth/sesion'
import { db } from '@/server/db'
import { historial } from '@/server/db/schema'
import { plano } from '@/lib/plano'
import { InformesVista } from './vista'

export const metadata = { title: 'Informes' }

export default async function PaginaInformes() {
  await exigirUsuario()
  const filas = await db.select().from(historial).orderBy(desc(historial.fecha_inicio), desc(historial.created_at))
  return <InformesVista filas={plano(filas)} />
}
