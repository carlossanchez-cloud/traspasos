import 'server-only'
import { and, asc, desc, eq } from 'drizzle-orm'
import { db } from '@/server/db'
import { inv_activos, inv_ingresos, inv_ofertas, type Usuario } from '@/server/db/schema'
import { falla } from '@/server/accion'
import { CAMPOS_ACTIVO, CAMPOS_NUEVO_INGRESO, CAMPOS_OFERTA, CAMPOS_SALIDA, CAMPOS_TECNICOS, aFila as aFilaBase, type CampoDef } from '@/lib/inventario-campos'
import { ESTADOS_OFERTA } from '@/lib/dominio/inventario'

// Los errores de validación de aFila llegan a la persona como mensaje.
const aFila = (c: CampoDef[], v: Record<string, any>) => { try { return aFilaBase(c, v) } catch (e: any) { return falla(e.message) } }

// Todo el inventario: cada ingreso con su activo y sus ofertas (más nuevas primero).
export async function listarInventario() {
  const [activos, ingresos, ofertas] = await Promise.all([
    db.select().from(inv_activos).orderBy(asc(inv_activos.id)),
    db.select().from(inv_ingresos).orderBy(desc(inv_ingresos.fecha_ingreso)),
    db.select().from(inv_ofertas).orderBy(desc(inv_ofertas.fecha), desc(inv_ofertas.created_at)),
  ])
  const porId = new Map(activos.map((a) => [a.id, a]))
  const porIngreso = new Map<string, typeof ofertas>()
  for (const o of ofertas) porIngreso.set(o.ingreso_id, [...(porIngreso.get(o.ingreso_id) ?? []), o])
  return { activos, ingresos: ingresos.map((i) => ({ ...i, activo: porId.get(i.activo_id) ?? null, ofertas: porIngreso.get(i.id) ?? [] })) }
}

// Ingreso nuevo: de un activo nuevo o de uno que ya estuvo y salió. El índice único impide dos ingresos abiertos.
export async function crearIngreso(d: Record<string, any>, u: Usuario) {
  const id = String(d.id ?? '').trim().toUpperCase()
  if (!id) falla('Escribe la placa o ID del activo.')
  const activo = aFila(CAMPOS_ACTIVO, d)
  const ingreso = aFila(CAMPOS_NUEVO_INGRESO, d)
  if (!activo.categoria) falla('La categoría es obligatoria.')
  if (!ingreso.situacion || !ingreso.fecha_ingreso) falla('El estado y la fecha de ingreso son obligatorios.')
  return db.transaction(async (tx) => {
    const [abierto] = await tx.select({ f: inv_ingresos.fecha_ingreso }).from(inv_ingresos).where(and(eq(inv_ingresos.activo_id, id), eq(inv_ingresos.en_inventario, true)))
    if (abierto) falla(`${id} ya está en inventario desde el ${abierto.f}.`)
    await tx.insert(inv_activos).values({ id, ...activo } as any).onConflictDoUpdate({ target: inv_activos.id, set: activo })
    const [r] = await tx.insert(inv_ingresos).values({ activo_id: id, en_inventario: true, actualizado_por: u.id, ...ingreso } as any).returning({ id: inv_ingresos.id })
    return r.id
  })
}

export async function editarIngreso(ingresoId: string, d: Record<string, any>, u: Usuario) {
  const tecnico = aFila(CAMPOS_TECNICOS, d)
  if (!tecnico.situacion || !tecnico.fecha_ingreso) falla('El estado y la fecha de ingreso son obligatorios.')
  const activo = aFila(CAMPOS_ACTIVO, Object.fromEntries(CAMPOS_ACTIVO.map(([k]) => [k, d[`a_${k}`]])))
  if (!activo.categoria) falla('La categoría es obligatoria.')
  await db.transaction(async (tx) => {
    const [ing] = await tx.update(inv_ingresos).set({ ...tecnico, actualizado_por: u.id, updated_at: new Date() }).where(eq(inv_ingresos.id, ingresoId)).returning({ activo_id: inv_ingresos.activo_id })
    if (!ing) falla('El ingreso no existe.')
    await tx.update(inv_activos).set(activo).where(eq(inv_activos.id, ing.activo_id))
  })
}

async function ingresoAbierto(ingresoId: string) {
  const [ing] = await db.select({ en: inv_ingresos.en_inventario }).from(inv_ingresos).where(eq(inv_ingresos.id, ingresoId))
  if (!ing) falla('El ingreso no existe.')
  if (!ing.en) falla('Este activo ya salió del inventario.')
}

export async function registrarOferta(ingresoId: string, d: Record<string, any>, u: Usuario) {
  const o = aFila(CAMPOS_OFERTA, d)
  if (!o.ofertante || !o.valor) falla('Escribe quién ofrece y el valor.')
  if (o.valor <= 0) falla('El valor debe ser mayor que cero.')
  await ingresoAbierto(ingresoId)
  await db.insert(inv_ofertas).values({ ingreso_id: ingresoId, creada_por: u.id, ...o, fecha: o.fecha ?? undefined, estado: o.estado ?? 'EN COMITÉ' } as any)
}

export async function cambiarEstadoOferta(id: string, estado: string) {
  if (!ESTADOS_OFERTA.includes(estado)) falla('Estado no válido.')
  const r = await db.update(inv_ofertas).set({ estado }).where(eq(inv_ofertas.id, id)).returning({ id: inv_ofertas.id })
  if (!r.length) falla('La oferta no existe.')
}

// Venta o recolocación: el activo sale del inventario.
export async function registrarSalida(ingresoId: string, d: Record<string, any>, u: Usuario) {
  const s = aFila(CAMPOS_SALIDA, d)
  if (!s.situacion || !s.valor_vendido || !s.fecha_salida) falla('El resultado, el valor y la fecha son obligatorios.')
  const r = await db.update(inv_ingresos).set({ ...s, en_inventario: false, actualizado_por: u.id, updated_at: new Date() })
    .where(and(eq(inv_ingresos.id, ingresoId), eq(inv_ingresos.en_inventario, true))).returning({ id: inv_ingresos.id })
  if (!r.length) falla('Este activo ya salió del inventario.')
}
