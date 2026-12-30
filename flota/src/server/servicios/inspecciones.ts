import 'server-only'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { db } from '@/server/db'
import { inspecciones, type Usuario } from '@/server/db/schema'
import { falla } from '@/server/accion'
import { guardarArchivo } from '@/server/archivos'
import { CATEGORIAS_ACTIVO, MIN_FOTOS, NIVELES, limpiarChecklist } from '@/lib/dominio/inspecciones'

export type Inspeccion = typeof inspecciones.$inferSelect

export const listarInspecciones = () => db.select().from(inspecciones).orderBy(desc(inspecciones.created_at))
export const inspeccionPorId = async (id: string) =>
  (/^[0-9a-f-]{36}$/i.test(id) ? (await db.select().from(inspecciones).where(eq(inspecciones.id, id)).limit(1))[0] ?? null : null)

const archivo = (fd: FormData, k: string) => { const f = fd.get(k); return f instanceof File && f.size > 0 ? f : null }
const texto = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? '').trim().slice(0, max) || null
const carpetaDe = (activo: string) => `inspecciones/${activo.replace(/[^\w-]+/g, '_')}`

export async function crearInspeccion(fd: FormData, u: Usuario) {
  const activo = texto(fd, 'activo', 60)?.toUpperCase() ?? falla('Escribe la placa o serie del activo.')
  const cliente = texto(fd, 'cliente', 200) ?? falla('Escribe el cliente.')
  let crudo: any
  try { crudo = JSON.parse(String(fd.get('checklist') ?? '')) } catch { falla('El checklist llegó incompleto.') }
  const r = limpiarChecklist(crudo)
  if ('error' in r) falla(r.error)
  const fotosArch = fd.getAll('foto').filter((f): f is File => f instanceof File && f.size > 0).slice(0, 30)
  if (fotosArch.length < MIN_FOTOS) falla(`Toma al menos ${MIN_FOTOS} fotos del activo.`)
  const firma = archivo(fd, 'firma') ?? falla('Falta la firma de quien inspecciona.')
  const fecha = String(fd.get('fecha') ?? '')
  const km = Number(fd.get('km_horas'))
  const nivel = String(fd.get('nivel_combustible') ?? '')
  const categoria = String(fd.get('categoria') ?? '')

  const carpeta = carpetaDe(activo)
  const fotos: string[] = []
  for (const f of fotosArch) fotos.push(await guardarArchivo(`${carpeta}/fotos`, f))
  const firma_url = await guardarArchivo(`${carpeta}/firma`, firma)
  const [nueva] = await db.insert(inspecciones).values({
    tipo: fd.get('tipo') === 'Recibido' ? 'Recibido' : 'Entrega', activo, cliente,
    descripcion_activo: texto(fd, 'descripcion_activo'), categoria: CATEGORIAS_ACTIVO.includes(categoria) ? categoria : null,
    contrato: texto(fd, 'contrato', 80), ciudad: texto(fd, 'ciudad', 80), direccion: texto(fd, 'direccion'),
    fecha: /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : undefined,
    km_horas: Number.isFinite(km) && km > 0 ? Math.round(km) : null,
    nivel_combustible: NIVELES.includes(nivel) ? nivel : null,
    checklist: 'checklist' in r ? r.checklist : null, observaciones: texto(fd, 'observaciones', 4000),
    fotos, firma_url, creada_por: u.id, creada_por_email: u.email,
  }).returning()
  return nueva
}

// Firma del cliente desde el enlace público (sin sesión). El enlace es el id (uuid aleatorio).
export async function firmarInspeccionPublica(id: string, fd: FormData) {
  const nombre = texto(fd, 'nombre_cliente', 120) ?? falla('Escribe tu nombre.')
  const firma = archivo(fd, 'firma') ?? falla('Falta la firma.')
  const i = await inspeccionPorId(id)
  if (!i || i.eliminada_en) falla('Este enlace ya no es válido.')
  if (i!.bloqueada) falla('Esta inspección ya fue firmada.')
  const firma_cliente_url = await guardarArchivo(`${carpetaDe(i!.activo)}/firma-cliente`, firma)
  const [ok] = await db.update(inspecciones).set({
    bloqueada: true, nombre_cliente: nombre, observaciones_cliente: texto(fd, 'observaciones_cliente', 2000), firma_cliente_url, firmada_en: new Date(),
  }).where(and(eq(inspecciones.id, id), eq(inspecciones.bloqueada, false), isNull(inspecciones.eliminada_en))).returning({ id: inspecciones.id })
  if (!ok) falla('Esta inspección ya fue firmada.')
}

// Solo si el cliente todavía no la firmó. No se borra: queda marcada.
export async function eliminarInspeccion(id: string) {
  const [ok] = await db.update(inspecciones).set({ eliminada_en: new Date() })
    .where(and(eq(inspecciones.id, id), eq(inspecciones.bloqueada, false), isNull(inspecciones.eliminada_en))).returning({ id: inspecciones.id })
  if (!ok) falla('No se puede eliminar: ya está firmada por el cliente o ya fue eliminada.')
}

export const claveDeInspeccion = (i: Inspeccion, clave: string) => [...i.fotos, i.firma_url, i.firma_cliente_url].includes(clave)
