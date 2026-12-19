import 'server-only'
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import { db } from '@/server/db'
import { actas, vehiculo_estados, vehiculos, NIVELES_COMBUSTIBLE, type Acta, type Usuario } from '@/server/db/schema'
import { falla } from '@/server/accion'
import { guardarArchivo } from '@/server/archivos'
import { CHECK_ITEMS, FOTOS_RECORRIDO, conResumen, novedadesConFoto } from '@/lib/dominio/actaChecklist'
import { fotosDeActa } from '@/lib/dominio/estadoActual'
import { numActa } from '@/lib/dominio/ciclosActas'
import { moverPorFirma } from './vehiculos'

export const listarActas = () => db.select().from(actas).orderBy(desc(actas.created_at))
export const listarActasActivas = () => db.select().from(actas).where(isNull(actas.eliminada_en)).orderBy(desc(actas.created_at))
export const actasDePlaca = (placa: string) => db.select().from(actas).where(and(eq(actas.placa, placa), isNull(actas.eliminada_en))).orderBy(desc(actas.created_at))
export const actaPorId = async (id: string) => (/^[0-9a-f-]{36}$/i.test(id) ? (await db.select().from(actas).where(eq(actas.id, id)).limit(1))[0] ?? null : null)

const archivo = (fd: FormData, k: string) => { const f = fd.get(k); return f instanceof File && f.size > 0 ? f : null }
const fechaValida = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : new Date().toISOString().slice(0, 10))

// Entrega de la placa que todavia no tiene su recibido (dentro de la transaccion).
async function entregaAbiertaTx(tx: any, placa: string): Promise<Acta | null> {
  const [e] = await tx.select().from(actas).where(and(
    eq(actas.placa, placa), eq(actas.tipo, 'Entrega'), isNull(actas.eliminada_en),
    sql`not exists (select 1 from actas x where x.acta_entrega_id = ${actas.id} and x.eliminada_en is null)`,
  )).orderBy(desc(actas.created_at)).limit(1)
  return e ?? null
}

// Crea un acta desde el formulario del gestor. Reglas (antes, trigger actas_antes_de_insertar):
// - Una Entrega no se puede crear si la placa tiene otra entrega sin recibido.
// - Un Recibido cierra la entrega abierta de la placa (si la hay).
// - Fotos del recorrido completas, foto de cada novedad y firma del gestor: obligatorias.
// El consecutivo lo pone la base de datos (columna identity).
export async function crearActa(fd: FormData, u: Usuario) {
  const tipo = fd.get('tipo') === 'Recibido' ? 'Recibido' : 'Entrega'
  const placa = String(fd.get('placa') ?? '').toUpperCase()
  const cliente = String(fd.get('cliente') ?? '').trim()
  if (!placa || !cliente) falla('Placa y cliente son obligatorios.')
  let checklist: any
  try { checklist = JSON.parse(String(fd.get('checklist') ?? '')) } catch { falla('El checklist llegó incompleto.') }
  for (const item of CHECK_ITEMS) if (!checklist?.[item]) falla('El checklist llegó incompleto.')

  const [v] = await db.select().from(vehiculos).where(eq(vehiculos.placa, placa))
  if (!v) falla(`La placa ${placa} no es un sustituto registrado.`)

  const faltan = FOTOS_RECORRIDO.filter((f) => !archivo(fd, `recorrido:${f.key}`))
  if (faltan.length) falla(`Faltan fotos del recorrido: ${faltan.map((f) => f.label).join(', ')}.`)
  const novedades = novedadesConFoto(checklist)
  const sinFoto = novedades.filter((n) => !archivo(fd, `novedad:${n.key}`))
  if (sinFoto.length) falla(`Falta la foto de: ${sinFoto.map((n) => n.parte).join(', ')}.`)
  const firma = archivo(fd, 'firma')
  if (!firma) falla('Falta la firma del gestor de flota.')

  // Validacion del ciclo antes de subir fotos (se repite dentro de la transaccion).
  const abiertaAntes = await entregaAbiertaTx(db, placa)
  if (tipo === 'Entrega' && abiertaAntes) falla(`La placa ${placa} tiene el acta entregado al cliente ${numActa(abiertaAntes)} sin recibido por Rentandes. Primero haz el recibido.`)

  const carpeta = `actas/${placa}`
  const fotos_recorrido: Record<string, string> = {}
  for (const f of FOTOS_RECORRIDO) fotos_recorrido[f.key] = await guardarArchivo(`${carpeta}/recorrido`, archivo(fd, `recorrido:${f.key}`)!)
  for (const n of novedades) checklist[n.item].partes[n.parte].foto = await guardarArchivo(`${carpeta}/novedades`, archivo(fd, `novedad:${n.key}`)!)
  const adicionales: string[] = []
  for (const f of fd.getAll('adicional')) if (f instanceof File && f.size > 0) adicionales.push(await guardarArchivo(`${carpeta}/fotos`, f))
  const firma_url = await guardarArchivo(`${carpeta}/firma`, firma!)

  const km = Number(fd.get('kilometraje'))
  const nivel = String(fd.get('nivel_combustible') ?? '')
  return db.transaction(async (tx) => {
    // Un acta a la vez por placa: evita dos entregas abiertas si dos gestores guardan al mismo tiempo.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'actas:' + placa}))`)
    const abierta = await entregaAbiertaTx(tx, placa)
    if (tipo === 'Entrega' && abierta) falla(`La placa ${placa} tiene el acta ${numActa(abierta)} sin recibido.`)
    const [nueva] = await tx.insert(actas).values({
      tipo, placa, cliente,
      acta_entrega_id: tipo === 'Recibido' ? abierta?.id ?? null : null,
      fecha: fechaValida(fd.get('fecha')),
      conductor: String(fd.get('conductor') ?? '').trim() || null,
      kilometraje: Number.isFinite(km) && km > 0 ? Math.round(km) : null,
      nivel_combustible: (NIVELES_COMBUSTIBLE as readonly string[]).includes(nivel) ? nivel : null,
      observaciones: String(fd.get('observaciones') ?? '').trim() || null,
      checklist: { ...conResumen(checklist), fotos_recorrido },
      fotos_urls: [...Object.values(fotos_recorrido), ...adicionales],
      firma_url,
      creada_por: u.id,
    }).returning()
    return nueva
  })
}

// Firma del cliente desde el enlace publico (sin sesion). El enlace es el id del acta (uuid aleatorio).
export async function firmarActaPublica(id: string, fd: FormData) {
  const nombre = String(fd.get('nombre_cliente') ?? '').trim()
  if (!nombre) falla('Escribe tu nombre.')
  const firma = archivo(fd, 'firma')
  if (!firma) falla('Falta la firma.')
  const acta = await actaPorId(id)
  if (!acta || acta.eliminada_en) falla('Este enlace ya no es válido.')
  if (acta!.bloqueada) falla('Esta acta ya fue firmada.')
  const fotos: string[] = []
  for (const f of fd.getAll('foto').slice(0, 12)) if (f instanceof File && f.size > 0) fotos.push(await guardarArchivo(`actas/${acta!.placa}/cliente`, f))
  const firma_cliente_url = await guardarArchivo(`actas/${acta!.placa}/firma-cliente`, firma!)
  await db.transaction(async (tx) => {
    const [a] = await tx.update(actas).set({
      bloqueada: true, nombre_cliente: nombre, observaciones_cliente: String(fd.get('observaciones_cliente') ?? '').trim() || null,
      fotos_urls_cliente: fotos, firma_cliente_url, firmada_en: new Date(),
    }).where(and(eq(actas.id, id), eq(actas.bloqueada, false), isNull(actas.eliminada_en))).returning()
    if (!a) falla('Esta acta ya fue firmada.')
    // La firma mueve el vehiculo: entrega firmada -> Asignado; recibido firmado -> En proceso de recepcion.
    await moverPorFirma(tx, a)
  })
}

// Solo actas incompletas (sin firma del cliente) y, si es entrega, sin su recibido. No se borra: queda marcada.
export async function eliminarActa(id: string, motivo: string, u: Usuario) {
  if (!motivo?.trim()) falla('Escribe el motivo de la eliminación.')
  await db.transaction(async (tx) => {
    const [a] = await tx.select().from(actas).where(eq(actas.id, id)).for('update')
    if (!a || a.eliminada_en) falla('El acta no existe o ya fue eliminada.')
    if (a.bloqueada) falla('El acta ya está firmada por el cliente: no se puede eliminar.')
    if (a.tipo === 'Entrega') {
      const [r] = await tx.select({ id: actas.id }).from(actas).where(and(eq(actas.acta_entrega_id, a.id), isNull(actas.eliminada_en)))
      if (r) falla('Esta entrega ya tiene su recibido: no se puede eliminar.')
    }
    await tx.update(actas).set({ eliminada_en: new Date(), eliminada_por_email: u.email, motivo_eliminacion: motivo.trim() }).where(eq(actas.id, id))
  })
}

// ¿La clave de archivo pertenece a esta acta? (para servir fotos al cliente sin sesion).
export const claveDeActa = (a: Acta, clave: string) =>
  [...fotosDeActa(a), ...(a.fotos_urls_cliente ?? []), a.firma_url, a.firma_cliente_url].includes(clave)

// ---- Estado actual del vehiculo (versiones) ----
export const estadosDe = (placa: string) => db.select().from(vehiculo_estados).where(eq(vehiculo_estados.placa, placa)).orderBy(desc(vehiculo_estados.created_at))
export const ultimoEstado = async (placa: string) => (await db.select().from(vehiculo_estados).where(eq(vehiculo_estados.placa, placa)).orderBy(desc(vehiculo_estados.created_at)).limit(1))[0] ?? null

// Guarda una version nueva (nunca sobrescribe). Las fotos pueden venir de un acta (claves existentes) o subirse.
export async function guardarEstadoActual(placa: string, fd: FormData, u: Usuario) {
  let checklist: any
  try { checklist = JSON.parse(String(fd.get('checklist') ?? '')) } catch { falla('El checklist llegó incompleto.') }
  const [v] = await db.select({ id: vehiculos.id }).from(vehiculos).where(eq(vehiculos.placa, placa))
  if (!v) falla('El vehículo no existe.')
  const existentes = fd.getAll('foto_existente').map(String).filter(Boolean)
  // Solo se aceptan claves de fotos que ya son de esta placa (de sus actas o de versiones anteriores).
  const permitidas = new Set<string>()
  for (const a of await actasDePlaca(placa)) fotosDeActa(a).forEach((c) => permitidas.add(c))
  for (const e of await estadosDe(placa)) e.fotos.forEach((c) => permitidas.add(c))
  const fotos = existentes.filter((c) => permitidas.has(c))
  for (const f of fd.getAll('foto')) if (f instanceof File && f.size > 0) fotos.push(await guardarArchivo(`vehiculos/${placa}/estado`, f))
  await db.insert(vehiculo_estados).values({
    placa, checklist: conResumen(checklist), fotos, observaciones: String(fd.get('observaciones') ?? '').trim() || null,
    creado_por: u.id, creado_por_email: u.email,
  })
}

// Ultimo estado actual de cada placa (para arrancar el checklist de una entrega).
export const ultimosEstados = async () => {
  const r = await db.execute(sql`select distinct on (placa) placa, checklist, created_at from vehiculo_estados order by placa, created_at desc`)
  return Object.fromEntries((r.rows as any[]).map((e) => [e.placa, { checklist: e.checklist, created_at: new Date(e.created_at).toISOString() }]))
}
