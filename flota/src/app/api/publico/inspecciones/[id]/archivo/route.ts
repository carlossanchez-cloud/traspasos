import { leerArchivo } from '@/server/archivos'
import { claveDeInspeccion, inspeccionPorId } from '@/server/servicios/inspecciones'

// Fotos y firmas de una inspección para el cliente sin sesión: solo las que son de esa inspección.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const clave = new URL(req.url).searchParams.get('k') ?? ''
  const i = await inspeccionPorId(id)
  if (!i || i.eliminada_en || !claveDeInspeccion(i, clave)) return new Response('No encontrado', { status: 404 })
  const a = await leerArchivo(clave)
  if (!a) return new Response('No existe', { status: 404 })
  return new Response(Buffer.from(a.datos), { headers: { 'content-type': a.tipo, 'cache-control': 'private, max-age=3600' } })
}
