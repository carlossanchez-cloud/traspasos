import { generateCodeVerifier, generateState } from 'arctic'
import { cookies } from 'next/headers'
import { google, googleConfigurado } from '@/server/auth/google'

// Paso 1 del login con Google: redirige a Google con state y PKCE (guardados en cookies de 10 minutos).
export async function GET() {
  if (!googleConfigurado()) return new Response('Falta configurar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET.', { status: 500 })
  const state = generateState()
  const verifier = generateCodeVerifier()
  const url = google().createAuthorizationURL(state, verifier, ['openid', 'email', 'profile'])
  url.searchParams.set('hd', 'rentandes.com') // Google muestra solo cuentas del dominio
  const jar = await cookies()
  const opts = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', maxAge: 600, path: '/' }
  jar.set('g_state', state, opts)
  jar.set('g_verifier', verifier, opts)
  return Response.redirect(url)
}
