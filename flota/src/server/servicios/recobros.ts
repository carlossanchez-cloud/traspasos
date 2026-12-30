import 'server-only'
import { asc, desc, eq } from 'drizzle-orm'
import { db } from '@/server/db'
import { historial, recobro_versiones, recobros, vehiculos, type Usuario } from '@/server/db/schema'
import { falla } from '@/server/accion'
import { ESTADOS_RECOBRO, TIPOS_RECOBRO, totalRecobro, type DatosRecobro } from '@/lib/dominio/recobros'

export const listarRecobros = () => db.select().from(recobros).orderBy(desc(recobros.consecutivo))
export const versionesDe = (id: string) => db.select().from(recobro_versiones).where(eq(recobro_versiones.recobro_id, id)).orderBy(asc(recobro_versiones.version))

const txt = (v: unknown, max = 500) => { const s = String(v ?? '').trim(); return s ? s.slice(0, max) : null }

export function validarRecobro(d: any): DatosRecobro {
  const datos: DatosRecobro = {
    cliente: txt(d?.cliente, 200) ?? falla('Escribe el cliente.'),
    nit: txt(d?.nit, 40), placa: txt(d?.placa, 20)?.toUpperCase() ?? null, contrato: txt(d?.contrato, 80),
    tipo: String(d?.tipo ?? ''), estado: String(d?.estado ?? 'Borrador'),
    fecha: String(d?.fecha ?? ''), responsable: txt(d?.responsable, 120), observaciones: txt(d?.observaciones, 4000),
    items: (Array.isArray(d?.items) ? d.items : []).filter((i: any) => txt(i?.concepto)).map((i: any) => ({
      concepto: txt(i.concepto, 300)!, cantidad: Number(i.cantidad || 1), valor_unitario: Number(i.valor_unitario),
    })),
    origen: d?.origen && typeof d.origen === 'object' ? { tipo: String(d.origen.tipo), id: String(d.origen.id), texto: txt(d.origen.texto) ?? undefined } : null,
  }
  if (!TIPOS_RECOBRO.includes(datos.tipo)) falla('Escoge el tipo de recobro.')
  if (!ESTADOS_RECOBRO.includes(datos.estado)) falla('Estado no válido.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha)) falla('La fecha no es válida.')
  if (!datos.items.length) falla('Agrega al menos un concepto a cobrar.')
  for (const i of datos.items) if (!Number.isFinite(i.cantidad) || i.cantidad <= 0 || !Number.isFinite(i.valor_unitario) || i.valor_unitario < 0) falla(`Revisa la cantidad y el valor de "${i.concepto}".`)
  return datos
}

const copia = (d: DatosRecobro) => ({ cliente: d.cliente, placa: d.placa ?? null, tipo: d.tipo, estado: d.estado, fecha: d.fecha, responsable: d.responsable ?? null, total: totalRecobro(d.items) })

export async function crearRecobro(d: any, u: Usuario) {
  const datos = validarRecobro(d)
  return db.transaction(async (tx) => {
    const [r] = await tx.insert(recobros).values({ ...copia(datos), creado_por: u.id }).returning()
    await tx.insert(recobro_versiones).values({ recobro_id: r.id, version: 1, datos, nota: 'Informe creado', creado_por: u.id, creado_por_email: u.email })
    return { id: r.id, consecutivo: r.consecutivo }
  })
}

// Guarda una versión nueva; la anterior queda intacta. `base` es la versión que la persona estaba corrigiendo: si
// alguien guardó otra mientras tanto, no se pisa su cambio.
export async function corregirRecobro(id: string, base: number, d: any, nota: string, u: Usuario) {
  const datos = validarRecobro(d)
  const motivo = txt(nota, 500) ?? falla('Cuenta en una frase qué corregiste.')
  return db.transaction(async (tx) => {
    const [r] = await tx.select().from(recobros).where(eq(recobros.id, id)).for('update')
    if (!r) falla('El informe no existe.')
    if (r.version_actual !== base) falla(`Mientras corregías, alguien guardó la versión ${r.version_actual}. Recarga para ver sus cambios.`)
    const version = r.version_actual + 1
    await tx.insert(recobro_versiones).values({ recobro_id: id, version, datos, nota: motivo, creado_por: u.id, creado_por_email: u.email })
    await tx.update(recobros).set({ ...copia(datos), version_actual: version, updated_at: new Date() }).where(eq(recobros.id, id))
    return version
  })
}

// Recobros creados desde otro módulo (p. ej. un préstamo con km adicional): id de origen → recobro.
export async function recobrosPorOrigen(tipo: string) {
  const filas = await db.select({ id: recobros.id, consecutivo: recobros.consecutivo, estado: recobros.estado, datos: recobro_versiones.datos })
    .from(recobro_versiones).innerJoin(recobros, eq(recobros.id, recobro_versiones.recobro_id)).where(eq(recobro_versiones.version, 1))
  const m: Record<string, { id: string; consecutivo: number | null; estado: string }> = {}
  for (const f of filas) { const o = (f.datos as any)?.origen; if (o?.tipo === tipo) m[o.id] = { id: f.id, consecutivo: f.consecutivo, estado: f.estado } }
  return m
}

export async function recobroConVersiones(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const [r] = await db.select().from(recobros).where(eq(recobros.id, id))
  return r ? { recobro: r, versiones: await versionesDe(id) } : null
}

// Autocompletar del formulario: clientes y responsables ya usados, placas de la flota.
export async function sugerenciasRecobro() {
  const [h, r, v] = await Promise.all([
    db.selectDistinct({ c: historial.cliente, a: historial.admin_flota }).from(historial),
    db.selectDistinct({ c: recobros.cliente, a: recobros.responsable }).from(recobros),
    db.select({ p: vehiculos.placa }).from(vehiculos).orderBy(asc(vehiculos.placa)),
  ])
  const unicos = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'es'))
  return { clientes: unicos([...h.map((x) => x.c), ...r.map((x) => x.c)]), responsables: unicos([...h.map((x) => x.a), ...r.map((x) => x.a)]), placas: v.map((x) => x.p) }
}
