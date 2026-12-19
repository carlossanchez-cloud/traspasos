import { usuarioActual } from '@/server/auth/sesion'
import { leerArchivo } from '@/server/archivos'

// Fotos y firmas para usuarios con sesion. El cliente sin sesion las ve por /api/publico/actas/[id]/archivo.
export async function GET(_: Request, ctx: { params: Promise<{ clave: string[] }> }) {
  if (!(await usuarioActual())) return new Response('Sin sesión', { status: 401 })
  const clave = (await ctx.params).clave.map(decodeURIComponent).join('/')
  const a = await leerArchivo(clave)
  if (!a) return new Response('No existe', { status: 404 })
  return new Response(Buffer.from(a.datos), { headers: { 'content-type': a.tipo, 'cache-control': 'private, max-age=3600' } })
}
