import 'server-only'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { db } from '@/server/db'
import { documentos_vehiculo, mantenimientos, parametros, repuestos, vehiculos, TIPOS_DOCUMENTO, TIPOS_MANTENIMIENTO, type Usuario } from '@/server/db/schema'
import { falla, leerForm } from '@/server/accion'
import { guardarArchivo } from '@/server/archivos'
import { actualizarVehiculo } from './vehiculos'
import { MTO_ITEMS } from '@/lib/dominio/maintenance'
import { PARAM_KM_INICIAL, type ParamKm } from '@/lib/dominio/gestionFlota'

const fechaOk = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const numero = (v: unknown, etiqueta: string, { min = 0, opcional = false } = {}) => {
  if (v == null || v === '') return opcional ? null : falla(`Falta ${etiqueta}.`)
  const n = Number(v)
  if (!Number.isFinite(n) || n < min) falla(`${etiqueta} no es válido.`)
  return n
}

// ---- Parámetros ----
export async function leerParametro<T>(clave: string, inicial: T): Promise<T> {
  const [p] = await db.select().from(parametros).where(eq(parametros.clave, clave))
  return p ? { ...inicial, ...(p.valor as T) } : inicial
}
export const paramKm = () => leerParametro<ParamKm>('km_adicional', PARAM_KM_INICIAL)
export const paramTarifa = () => leerParametro<{ tarifa_dia: number }>('rentabilidad', { tarifa_dia: 180000 })

export async function guardarParametro(clave: 'km_adicional' | 'rentabilidad', valor: Record<string, unknown>) {
  const limpio = Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, numero(v, k, { min: 0 })]))
  await db.insert(parametros).values({ clave, valor: limpio }).onConflictDoUpdate({ target: parametros.clave, set: { valor: limpio, updated_at: new Date() } })
}

// ---- Mantenimientos ----
export const listarMantenimientos = () => db.select().from(mantenimientos).orderBy(desc(mantenimientos.fecha), desc(mantenimientos.created_at))
export const listarRepuestos = () => db.select().from(repuestos).orderBy(desc(repuestos.fecha), desc(repuestos.created_at))

// Registra un mantenimiento con sus repuestos. Los ítems cambiados (aceite, llantas…) quedan en cero desde este km
// en la ficha del vehículo, y el km del vehículo sube si el del mantenimiento es mayor.
export async function registrarMantenimiento(fd: FormData, u: Usuario) {
  const d = leerForm(fd)
  const placa = String(d.placa ?? '').toUpperCase()
  if (!fechaOk(d.fecha)) falla('La fecha no es válida.')
  const km = numero(d.km, 'el kilometraje')!
  const tipo = d.tipo ?? 'Preventivo'
  if (!TIPOS_MANTENIMIENTO.includes(tipo as any)) falla('Tipo de mantenimiento no válido.')
  const items = fd.getAll('item').map(String).filter((k) => MTO_ITEMS.some((i) => i.key === k))
  let lista: any[] = []
  try { lista = JSON.parse(String(fd.get('repuestos') || '[]')) } catch { falla('Los repuestos llegaron incompletos.') }
  const lineas = lista.filter((r) => String(r?.repuesto ?? '').trim()).map((r) => ({
    repuesto: String(r.repuesto).trim(), marca: String(r.marca ?? '').trim() || null,
    cantidad: numero(r.cantidad || 1, `la cantidad de ${r.repuesto}`, { min: 0.01 })!, valor_unitario: numero(r.valor_unitario, `el valor de ${r.repuesto}`)!,
  }))
  if (!items.length && !lineas.length && !d.descripcion) falla('Marca qué se cambió, agrega repuestos o describe el trabajo.')
  const factura = fd.get('factura')
  const clave = factura instanceof File && factura.size > 0 ? await guardarArchivo(`mantenimientos/${placa}`, factura, { documento: true }) : null

  return db.transaction(async (tx) => {
    const [v] = await tx.select().from(vehiculos).where(eq(vehiculos.placa, placa)).for('update')
    if (!v) falla('El vehículo no existe.')
    const [m] = await tx.insert(mantenimientos).values({
      placa, fecha: d.fecha!, km, tipo, items, taller: d.taller, ciudad: d.ciudad ?? v.ciudad,
      costo_mano_obra: numero(d.costo_mano_obra, 'la mano de obra', { opcional: true }), descripcion: d.descripcion, factura: clave, creado_por: u.id,
    }).returning()
    if (lineas.length) {
      await tx.insert(repuestos).values(lineas.map((l) => ({ ...l, mantenimiento_id: m.id, placa, referencia_vehiculo: v.modelo, fecha: d.fecha!, proveedor: d.taller, ciudad: d.ciudad ?? v.ciudad, creado_por: u.id })))
    }
    const detalle: Record<string, any> = { ...((v.mto_detalle as any) ?? {}) }
    for (const k of items) detalle[k] = { ...(detalle[k] ?? {}), km }
    await actualizarVehiculo(tx, placa, {
      mto_detalle: detalle, km_actual: Math.max(v.km_actual, km),
      ...(tipo === 'Preventivo' && items.length ? { km_ultimo_mto: Math.max(v.km_ultimo_mto, km) } : {}),
    })
    return m.id
  })
}

// Repuesto comprado por fuera de un mantenimiento (para la guía de precios).
export async function registrarRepuesto(d: Record<string, any>, u: Usuario) {
  if (!String(d.repuesto ?? '').trim()) falla('Escribe el repuesto.')
  if (!fechaOk(d.fecha)) falla('La fecha no es válida.')
  const placa = d.placa ? String(d.placa).toUpperCase() : null
  const [v] = placa ? await db.select({ modelo: vehiculos.modelo }).from(vehiculos).where(eq(vehiculos.placa, placa)) : []
  await db.insert(repuestos).values({
    placa, referencia_vehiculo: String(d.referencia_vehiculo ?? '').trim() || v?.modelo || null, fecha: d.fecha,
    repuesto: String(d.repuesto).trim(), marca: d.marca || null, proveedor: d.proveedor || null, ciudad: d.ciudad || null,
    cantidad: numero(d.cantidad || 1, 'la cantidad', { min: 0.01 })!, valor_unitario: numero(d.valor_unitario, 'el valor unitario')!, creado_por: u.id,
  })
}

// ---- Documentos ----
export const listarDocumentos = () => db.select().from(documentos_vehiculo).where(isNull(documentos_vehiculo.eliminado_en)).orderBy(documentos_vehiculo.placa, desc(documentos_vehiculo.created_at))

export async function subirDocumento(fd: FormData, u: Usuario) {
  const d = leerForm(fd)
  const placa = String(d.placa ?? '').toUpperCase()
  if (!TIPOS_DOCUMENTO.includes(d.tipo as any)) falla('Escoge el tipo de documento.')
  if (d.vence && !fechaOk(d.vence)) falla('La fecha de vencimiento no es válida.')
  const archivo = fd.get('archivo')
  if (!(archivo instanceof File) || !archivo.size) falla('Adjunta el archivo (PDF o foto).')
  const [v] = await db.select({ id: vehiculos.id }).from(vehiculos).where(eq(vehiculos.placa, placa))
  if (!v) falla('El vehículo no existe.')
  const clave = await guardarArchivo(`documentos/${placa}`, archivo as File, { documento: true })
  await db.transaction(async (tx) => {
    await tx.insert(documentos_vehiculo).values({ placa, tipo: d.tipo!, nombre: d.nombre || (archivo as File).name, archivo: clave, vence: d.vence, notas: d.notas, subido_por: u.id, subido_por_email: u.email })
    // SOAT y RTM también actualizan la fecha que se ve en la flota.
    if (d.vence && d.tipo === 'SOAT') await actualizarVehiculo(tx, placa, { soat: d.vence })
    if (d.vence && d.tipo === 'Revisión técnico-mecánica') await actualizarVehiculo(tx, placa, { rtm: d.vence })
  })
}

export async function eliminarDocumento(id: string) {
  const r = await db.update(documentos_vehiculo).set({ eliminado_en: new Date() }).where(and(eq(documentos_vehiculo.id, id), isNull(documentos_vehiculo.eliminado_en))).returning({ id: documentos_vehiculo.id })
  if (!r.length) falla('El documento no existe.')
}

