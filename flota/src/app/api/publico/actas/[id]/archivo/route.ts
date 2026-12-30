import { leerArchivo } from '@/server/archivos'
import { actaPorId, claveDeActa } from '@/server/servicios/actas'

// Fotos y firmas de un acta para el cliente que abre el enlace sin sesion: solo las que son de esa acta.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const clave = new URL(req.url).searchParams.get('k') ?? ''
  const acta = await actaPorId(id)
  if (!acta || acta.eliminada_en || !claveDeActa(acta, clave)) return new Response('No encontrado', { status: 404 })
  const a = await leerArchivo(clave)
  if (!a) return new Response('No existe', { status: 404 })
  return new Response(Buffer.from(a.datos), { headers: { 'content-type': a.tipo, 'cache-control': 'private, max-age=3600' } })
}
