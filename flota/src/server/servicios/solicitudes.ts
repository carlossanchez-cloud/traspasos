import 'server-only'
import { and, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/server/db'
import { solicitudes, vehiculos, TIPOS_VEHICULO, type Usuario } from '@/server/db/schema'
import { falla } from '@/server/accion'
import { actualizarVehiculo } from './vehiculos'

export const listarSolicitudes = () => db.select().from(solicitudes).orderBy(desc(solicitudes.created_at))
export const contarPendientes = async () =>
  (await db.select({ n: sql<number>`count(*)::int` }).from(solicitudes).where(eq(solicitudes.estado, 'Pendiente')))[0].n

const fecha = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)

export async function crearSolicitud(d: Record<string, string | null>, u: Usuario) {
  const placa = d.placa_contrato?.toUpperCase().replace(/\s+/g, '')
  if (!placa || !d.ciudad || !d.admin_flota || !d.cliente_empresa) falla('Completa placa, ciudad, administrador de flota y cliente.')
  const inicio = fecha(d.fecha_inicio)
  const fin = fecha(d.fecha_fin)
  if (!inicio || !fin) falla('La fecha requerida y la fecha estimada de devolución son obligatorias.')
  if (fin! < inicio!) falla('La fecha estimada de devolución no puede ser antes de la fecha requerida.')
  const tipo = d.tipo_vehiculo ?? 'Automóvil'
  if (!(TIPOS_VEHICULO as readonly string[]).includes(tipo)) falla('Tipo de vehículo no válido.')
  await db.insert(solicitudes).values({
    placa_contrato: placa!, tipo_vehiculo: tipo, ciudad: d.ciudad!, admin_flota: d.admin_flota!, cliente_empresa: d.cliente_empresa!,
    fecha_inicio: inicio!, fecha_fin: fin, observaciones: d.observaciones, creada_por: u.id,
  })
}

// Asigna un vehiculo propio: en una transaccion, el vehiculo (que debe seguir Disponible) pasa a En proceso de
// entrega con los datos del cliente, y la solicitud queda Resuelta con una copia de como estaba el vehiculo.
export async function asignarVehiculo(solicitudId: string, placa: string, u: Usuario) {
  await db.transaction(async (tx) => {
    const [s] = await tx.select().from(solicitudes).where(and(eq(solicitudes.id, solicitudId), eq(solicitudes.estado, 'Pendiente'))).for('update')
    if (!s) falla('La solicitud no existe o ya fue resuelta.')
    const [v] = await tx.select().from(vehiculos).where(eq(vehiculos.placa, placa))
    const movido = await actualizarVehiculo(tx, placa, {
      estado: 'En proceso de entrega', cliente: s.cliente_empresa, admin_flota: s.admin_flota,
      fecha_inicio: s.fecha_inicio, fecha_fin: s.fecha_fin, placa_sustituida: s.placa_contrato, novedades_asignacion: s.observaciones,
    }, 'Disponible')
    if (!movido || !v) falla(`El vehículo ${placa} ya no está disponible.`)
    await tx.update(solicitudes).set({
      estado: 'Resuelta', vehiculo_asignado_placa: placa, resuelta_por: u.id, resuelta_at: new Date(),
      vehiculo_al_asignar: {
        placa: v.placa, modelo: v.modelo, tipo_vehiculo: v.tipo_vehiculo, ciudad: v.ciudad, km_actual: v.km_actual,
        nivel_combustible: v.nivel_combustible, soat: v.soat, rtm: v.rtm, seguro_activo: v.seguro_activo, aseguradora: v.aseguradora,
        km_ultimo_mto: v.km_ultimo_mto, frecuencia_mto: v.frecuencia_mto, observaciones: v.observaciones, nombre_ubicacion: v.nombre_ubicacion,
      },
    }).where(eq(solicitudes.id, s.id))
  })
}

// Sin vehiculo propio: se cierra con uno de un proveedor externo.
export async function asignarTercerizado(solicitudId: string, proveedor: string, tarifa: number, u: Usuario) {
  if (!proveedor?.trim()) falla('Escribe el proveedor del arrendamiento tercerizado.')
  if (!(tarifa > 0)) falla('La tarifa diaria debe ser mayor que cero.')
  const r = await db.update(solicitudes).set({
    estado: 'Resuelta', tercerizado: true, proveedor_tercerizado: proveedor.trim(), tarifa_diaria_tercerizado: tarifa,
    vehiculo_asignado_placa: null, resuelta_por: u.id, resuelta_at: new Date(),
  }).where(and(eq(solicitudes.id, solicitudId), eq(solicitudes.estado, 'Pendiente'))).returning({ id: solicitudes.id })
  if (!r.length) falla('La solicitud no existe o ya fue resuelta.')
}

export async function cancelarSolicitud(solicitudId: string, motivo: string, u: Usuario) {
  if (!motivo?.trim()) falla('Escribe el motivo de la cancelación.')
  const r = await db.update(solicitudes).set({
    estado: 'Cancelada', cancelada_por: u.id, cancelada_at: new Date(), motivo_cancelacion: motivo.trim(),
  }).where(and(eq(solicitudes.id, solicitudId), eq(solicitudes.estado, 'Pendiente'))).returning({ id: solicitudes.id })
  if (!r.length) falla('La solicitud no existe o ya no está pendiente.')
}
