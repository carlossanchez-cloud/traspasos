import 'server-only'
import { and, count, eq, inArray, isNull, sql } from 'drizzle-orm'
import { db } from '@/server/db'
import { actas, inspecciones, inv_ingresos, recobros, solicitudes, vehiculos } from '@/server/db/schema'
import { MTO_ITEMS, itemPct } from '@/lib/dominio/maintenance'
import { todayISO } from '@/lib/dominio/format'

// Cifras en vivo para el menú principal: cómo está cada módulo y qué espera acción hoy.
export async function resumenMenu() {
  const hoy = todayISO()
  const [flota, [sol], [actasSin], [inv], [insp], [rec]] = await Promise.all([
    db.select({ estado: vehiculos.estado, soat: vehiculos.soat, rtm: vehiculos.rtm, km: vehiculos.km_actual, mto: vehiculos.mto_detalle }).from(vehiculos),
    db.select({ n: count() }).from(solicitudes).where(eq(solicitudes.estado, 'Pendiente')),
    db.select({ n: count() }).from(actas).where(and(isNull(actas.eliminada_en), eq(actas.bloqueada, false))),
    db.select({ n: count() }).from(inv_ingresos).where(eq(inv_ingresos.en_inventario, true)),
    db.select({ n: count() }).from(inspecciones).where(and(isNull(inspecciones.eliminada_en), eq(inspecciones.bloqueada, false))),
    db.select({ n: count(), total: sql<number>`coalesce(sum(${recobros.total}), 0)::float` }).from(recobros).where(inArray(recobros.estado, ['Enviado al cliente', 'En gestión'])),
  ])
  const por = (e: string) => flota.filter((v) => v.estado === e).length
  return {
    flota: {
      total: flota.length, disponibles: por('Disponible'), asignados: por('Asignado'), taller: por('Taller'),
      enProceso: flota.filter((v) => v.estado.startsWith('En proceso')).length,
    },
    solicitudesPendientes: sol.n,
    actasSinFirma: actasSin.n,
    enInventario: inv.n,
    documentosVencidos: flota.filter((v) => (v.soat && v.soat < hoy) || (v.rtm && v.rtm < hoy)).length,
    mantenimientoVencido: flota.filter((v) => MTO_ITEMS.some((i) => (v.mto as any)?.[i.key] && itemPct(i, v.mto, v.km) >= 100)).length,
    inspeccionesSinFirma: insp.n,
    porCobrar: { n: rec.n, total: rec.total },
  }
}
export type ResumenMenu = Awaited<ReturnType<typeof resumenMenu>>
