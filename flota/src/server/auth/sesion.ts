import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq, lt } from 'drizzle-orm'
import { db } from '@/server/db'
import { sesiones, usuarios, type Rol, type Usuario } from '@/server/db/schema'

// Sesion propia: cookie httpOnly con un token aleatorio; en la base solo se guarda su sha256.
const COOKIE = 'flota_sesion'
const DURACION_DIAS = 30
const hash = (token: string) => createHash('sha256').update(token).digest('hex')

export async function crearSesion(usuarioId: string) {
  const token = randomBytes(32).toString('base64url')
  const expira = new Date(Date.now() + DURACION_DIAS * 86400_000)
  await db.insert(sesiones).values({ id: hash(token), usuario_id: usuarioId, expira_en: expira })
  await db.delete(sesiones).where(lt(sesiones.expira_en, new Date())) // limpia las vencidas
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', expires: expira,
  })
}

export async function cerrarSesion() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await db.delete(sesiones).where(eq(sesiones.id, hash(token)))
  jar.delete(COOKIE)
}

export async function usuarioActual(): Promise<Usuario | null> {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const [fila] = await db.select({ u: usuarios, expira: sesiones.expira_en }).from(sesiones)
    .innerJoin(usuarios, eq(usuarios.id, sesiones.usuario_id)).where(eq(sesiones.id, hash(token))).limit(1)
  if (!fila || fila.expira < new Date()) return null
  return fila.u
}

// Para paginas: sin sesion lleva al login; sin el rol pedido, al menu principal.
export async function exigirUsuario(...roles: Rol[]): Promise<Usuario> {
  const u = await usuarioActual()
  if (!u) redirect('/login')
  if (roles.length && !roles.includes(u.rol)) redirect('/')
  return u
}

// Para acciones del servidor: lanza un error con mensaje (la pantalla lo muestra) en vez de redirigir.
export async function permitir(...roles: Rol[]): Promise<Usuario> {
  const u = await usuarioActual()
  if (!u) throw new ErrorPermiso('Tu sesión terminó. Vuelve a entrar.')
  if (roles.length && !roles.includes(u.rol)) throw new ErrorPermiso('Tu rol no permite hacer esto.')
  return u
}

export class ErrorPermiso extends Error {}
