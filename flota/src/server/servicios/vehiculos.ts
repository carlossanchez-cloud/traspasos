import 'server-only'
import { and, asc, desc, eq, isNull, isNotNull, sql } from 'drizzle-orm'
import { db, type Tx } from '@/server/db'
import { ciudades, historial, vehiculos, ESTADOS_VEHICULO, NIVELES_COMBUSTIBLE, TIPOS_VEHICULO, type EstadoVehiculo, type Vehiculo } from '@/server/db/schema'
import { falla } from '@/server/accion'
import { requiresKmUpdate } from '@/lib/dominio/kmGuard'

export const listarVehiculos = () => db.select().from(vehiculos).orderBy(asc(vehiculos.placa))
export const listarCiudades = async () => (await db.select().from(ciudades).orderBy(asc(ciudades.nombre))).map((c) => c.nombre)
export const vehiculoPorId = async (id: string) => (await db.select().from(vehiculos).where(eq(vehiculos.id, id)).limit(1))[0] ?? null
export const vehiculoPorPlaca = async (placa: string) => (await db.select().from(vehiculos).where(eq(vehiculos.placa, placa)).limit(1))[0] ?? null
export const historialDe = (placa: string) => db.select().from(historial).where(eq(historial.placa, placa)).orderBy(desc(historial.fecha_inicio), desc(historial.created_at))

const hoy = () => new Date().toISOString().slice(0, 10)

type Cambios = Partial<Omit<Vehiculo, 'id' | 'created_at' | 'updated_at' | 'fecha_estado'>>

// Unico camino para cambiar un vehiculo: bloquea la fila y, si cambia el estado, lleva el historial (lo que en
// Supabase hacia el trigger track_vehicle_history): cierra el periodo de Asignado/Taller que termina y abre uno nuevo
// si entra a Asignado o Taller. Con `soloSiEstado` no toca nada si el vehiculo ya no esta en ese estado (devuelve null).
export async function actualizarVehiculo(tx: Tx, placa: string, cambios: Cambios, soloSiEstado?: EstadoVehiculo): Promise<Vehiculo | null> {
  const [antes] = await tx.select().from(vehiculos).where(eq(vehiculos.placa, placa)).for('update')
  if (!antes) return null
  if (soloSiEstado && antes.estado !== soloSiEstado) return null
  const nuevo = { ...antes, ...cambios }
  const cambiaEstado = antes.estado !== nuevo.estado

  if (cambiaEstado && (antes.estado === 'Asignado' || antes.estado === 'Taller')) {
    await tx.update(historial).set({
      fecha_devolucion_real: hoy(),
      novedades_retorno: nuevo.observaciones || `Vehículo pasó a estado: ${nuevo.estado}`,
      km_fin: nuevo.km_actual,
    }).where(and(eq(historial.placa, antes.placa), isNull(historial.fecha_devolucion_real)))
  }
  if (cambiaEstado && (nuevo.estado === 'Asignado' || nuevo.estado === 'Taller')) {
    const asig = nuevo.estado === 'Asignado'
    await tx.insert(historial).values({
      placa: nuevo.placa,
      tipo: nuevo.estado,
      cliente: asig ? nuevo.cliente : nuevo.nombre_ubicacion || 'Taller Interno',
      admin_flota: asig ? nuevo.admin_flota : 'RENTANDES',
      fecha_inicio: asig ? nuevo.fecha_inicio || hoy() : hoy(),
      fecha_fin: asig ? nuevo.fecha_fin : null,
      novedades_asignacion: asig ? nuevo.novedades_asignacion : nuevo.observaciones,
      placa_sustituida: asig ? nuevo.placa_sustituida : 'N/A',
      km_inicio: nuevo.km_actual,
    })
  }

  const [guardado] = await tx.update(vehiculos).set({
    ...cambios,
    updated_at: new Date(),
    ...(cambiaEstado ? { fecha_estado: hoy() } : {}),
  }).where(eq(vehiculos.id, antes.id)).returning()
  return guardado
}

// ---- Formulario de vehiculo (crear / editar), solo administrador ----

const num = (v: unknown, def = 0) => (v === null || v === undefined || v === '' ? def : Number(v))
const fecha = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)
const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

export function validarVehiculo(d: Record<string, any>): Cambios {
  const placa = texto(d.placa)?.toUpperCase().replace(/\s+/g, '')
  const modelo = texto(d.modelo)
  const ciudad = texto(d.ciudad)
  if (!placa || !modelo || !ciudad) falla('Placa, modelo y ciudad son obligatorios.')
  if (!/^[A-Z0-9-]{4,10}$/.test(placa!)) falla('La placa solo puede tener letras y números.')
  const estado = (d.estado ?? 'Disponible') as EstadoVehiculo
  if (!ESTADOS_VEHICULO.includes(estado)) falla('Estado no válido.')
  const tipo = d.tipo_vehiculo ?? 'Automóvil'
  if (!(TIPOS_VEHICULO as readonly string[]).includes(tipo)) falla('Tipo de vehículo no válido.')
  const nivel = d.nivel_combustible ?? 'Lleno'
  if (!(NIVELES_COMBUSTIBLE as readonly string[]).includes(nivel)) falla('Nivel de combustible no válido.')
  const km = num(d.km_actual)
  if (!Number.isFinite(km) || km < 0) falla('El kilometraje debe ser un número positivo.')
  const conCliente = estado !== 'Disponible' && estado !== 'Taller'
  return {
    placa: placa!, modelo: modelo!, ciudad: ciudad!, estado, tipo_vehiculo: tipo, nivel_combustible: nivel,
    km_actual: Math.round(km),
    km_ultimo_mto: Math.round(num(d.km_ultimo_mto)),
    frecuencia_mto: Math.round(num(d.frecuencia_mto, 10000)),
    soat: fecha(d.soat), rtm: fecha(d.rtm),
    seguro_activo: d.seguro_activo === undefined ? true : d.seguro_activo === true || d.seguro_activo === 'on' || d.seguro_activo === 'true',
    aseguradora: texto(d.aseguradora),
    observaciones: texto(d.observaciones),
    nombre_ubicacion: texto(d.nombre_ubicacion),
    ubicacion: texto(d.ubicacion),
    cliente: conCliente ? texto(d.cliente) : null,
    admin_flota: conCliente ? texto(d.admin_flota) : null,
    placa_sustituida: conCliente ? texto(d.placa_sustituida) : null,
    fecha_inicio: conCliente ? fecha(d.fecha_inicio) : null,
    fecha_fin: conCliente ? fecha(d.fecha_fin) : null,
    novedades_asignacion: conCliente ? texto(d.novedades_asignacion) : null,
    ...(d.mto_detalle !== undefined ? { mto_detalle: d.mto_detalle } : {}),
  }
}

export async function crearVehiculo(d: Record<string, any>, fotoPath?: string | null) {
  const datos = validarVehiculo(d)
  return db.transaction(async (tx) => {
    const [v] = await tx.insert(vehiculos).values({ ...(datos as any), foto_path: fotoPath ?? null }).returning()
    if (v.estado === 'Asignado' || v.estado === 'Taller') {
      // Un vehiculo que se crea ya asignado o en taller abre su periodo en el historial.
      await tx.update(vehiculos).set({ estado: 'Disponible' }).where(eq(vehiculos.id, v.id))
      await actualizarVehiculo(tx, v.placa, { estado: v.estado })
    }
    return v
  })
}

export async function editarVehiculo(id: string, d: Record<string, any>, fotoPath?: string | null) {
  const datos = validarVehiculo(d)
  return db.transaction(async (tx) => {
    const [actual] = await tx.select().from(vehiculos).where(eq(vehiculos.id, id))
    if (!actual) falla('El vehículo ya no existe.')
    // De Asignado a Disponible sin cambiar el km: se olvida actualizarlo (pedido de Alejo).
    if (requiresKmUpdate(actual.estado, datos.estado, actual.km_actual, datos.km_actual)) {
      falla('El vehículo pasa de Asignado a Disponible: actualiza el kilometraje antes de guardar.')
    }
    if (datos.placa !== actual.placa) {
      await tx.update(vehiculos).set({ placa: datos.placa! }).where(eq(vehiculos.id, id))
    }
    return actualizarVehiculo(tx, datos.placa!, { ...datos, ...(fotoPath ? { foto_path: fotoPath } : {}) })
  })
}

export async function eliminarVehiculo(id: string) {
  const [v] = await db.select().from(vehiculos).where(eq(vehiculos.id, id))
  if (!v) return
  if (v.estado !== 'Disponible' && v.estado !== 'Taller') falla(`${v.placa} está ${v.estado.toLowerCase()}: termina ese proceso antes de eliminarlo.`)
  await db.delete(vehiculos).where(eq(vehiculos.id, id))
}

// El administrador revisa la recepcion (acta de entrega frente a la de recibido) y decide: Disponible o Taller.
export async function revisarRecepcion(placa: string, destino: 'Disponible' | 'Taller', nota: string | null) {
  if (destino !== 'Disponible' && destino !== 'Taller') falla('Destino no válido.')
  const n = nota?.trim() || null
  if (destino === 'Taller' && !n) falla('Describe la novedad por la que el vehículo pasa a taller.')
  await db.transaction(async (tx) => {
    const v = await actualizarVehiculo(tx, placa, {
      estado: destino, cliente: null, admin_flota: null, fecha_inicio: null, fecha_fin: null,
      placa_sustituida: null, novedades_asignacion: null,
      ...(destino === 'Taller' ? { observaciones: n } : {}),
    }, 'En proceso de recepción')
    if (!v) falla(`El vehículo ${placa} no está en proceso de recepción.`)
    // El periodo de Asignado se cerro al firmar el recibido; aqui queda la conclusion de la revision.
    const [ultimo] = await tx.select({ id: historial.id }).from(historial)
      .where(and(eq(historial.placa, placa), eq(historial.tipo, 'Asignado'), isNotNull(historial.fecha_devolucion_real)))
      .orderBy(desc(historial.fecha_devolucion_real), desc(historial.created_at)).limit(1)
    if (ultimo) {
      await tx.update(historial).set({
        novedades_retorno: destino === 'Disponible'
          ? `Recepción aceptada: mismas condiciones de la entrega.${n ? ' ' + n : ''}`
          : `Recepción con novedad, pasa a taller: ${n}`,
      }).where(eq(historial.id, ultimo.id))
    }
  })
}

// Firma del cliente en un acta: mueve el vehiculo en su ciclo (antes, trigger actas_firma_mueve_vehiculo).
export async function moverPorFirma(tx: Tx, acta: { tipo: string; placa: string; kilometraje: number | null; nivel_combustible: string | null }) {
  if (acta.tipo === 'Entrega') {
    await actualizarVehiculo(tx, acta.placa, { estado: 'Asignado' }, 'En proceso de entrega')
  } else if (acta.tipo === 'Recibido') {
    const [v] = await tx.select().from(vehiculos).where(eq(vehiculos.placa, acta.placa))
    if (!v) return
    await actualizarVehiculo(tx, acta.placa, {
      estado: 'En proceso de recepción',
      km_actual: Math.max(v.km_actual, acta.kilometraje ?? 0),
      nivel_combustible: (NIVELES_COMBUSTIBLE as readonly string[]).includes(acta.nivel_combustible ?? '') ? acta.nivel_combustible! : v.nivel_combustible,
    }, 'Asignado')
  }
}

// ---- Ciudades ----
export async function agregarCiudad(nombre: string) {
  const n = nombre.trim()
  if (!n) falla('Escribe el nombre de la ciudad.')
  await db.insert(ciudades).values({ nombre: n }).onConflictDoNothing()
}
export async function eliminarCiudad(nombre: string) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(vehiculos).where(eq(vehiculos.ciudad, nombre))
  if (n > 0) falla(`${nombre} tiene ${n} vehículo(s): muévelos antes de eliminarla.`)
  await db.delete(ciudades).where(eq(ciudades.nombre, nombre))
}
