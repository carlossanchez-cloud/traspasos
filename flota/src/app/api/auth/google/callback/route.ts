import { decodeIdToken } from 'arctic'
import { cookies } from 'next/headers'
import { google } from '@/server/auth/google'
import { crearSesion } from '@/server/auth/sesion'
import { DOMINIO, usuarioPorCorreo } from '@/server/auth/usuarios'

// Paso 2: Google devuelve el codigo; se valida, se exige un correo verificado @rentandes.com y se abre la sesion.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const jar = await cookies()
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const login = (error: string) => Response.redirect(new URL(`/login?error=${error}`, process.env.APP_URL ?? url.origin))
  if (!code || !state || state !== jar.get('g_state')?.value) return login('estado')
  try {
    const tokens = await google().validateAuthorizationCode(code, jar.get('g_verifier')?.value ?? '')
    const claims = decodeIdToken(tokens.idToken()) as { email?: string; email_verified?: boolean; name?: string }
    if (!claims.email || !claims.email_verified || !claims.email.toLowerCase().endsWith(DOMINIO)) return login('dominio')
    const u = await usuarioPorCorreo(claims.email, claims.name)
    await crearSesion(u.id)
    return Response.redirect(new URL('/', process.env.APP_URL ?? url.origin))
  } catch {
    return login('google')
  }
}
