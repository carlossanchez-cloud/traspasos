import { redirect } from 'next/navigation'
import { crearSesion, usuarioActual } from '@/server/auth/sesion'
import { usuarioPorCorreo } from '@/server/auth/usuarios'
import { googleConfigurado } from '@/server/auth/google'
import type { Rol } from '@/server/db/schema'

export const metadata = { title: 'Entrar' }

const ERRORES: Record<string, string> = {
  dominio: 'Solo pueden entrar correos @rentandes.com.',
  estado: 'El inicio de sesión venció. Intenta de nuevo.',
  google: 'Google no respondió. Intenta de nuevo.',
}

// Acceso de prueba: entra como un usuario de cada rol sin Google. Solo con DEV_LOGIN=1 y nunca en producción (la
// imagen Docker corre en modo producción, así que ahí no existe aunque alguien deje DEV_LOGIN=1).
const accesoPrueba = () => process.env.DEV_LOGIN === '1' && process.env.NODE_ENV !== 'production'

async function entrarPrueba(form: FormData) {
  'use server'
  if (!accesoPrueba()) return
  const rol = form.get('rol') as Rol
  const email = { admin: 'alejandro.duenas@rentandes.com', gestor: 'gestor.prueba@rentandes.com', lector: 'lector.prueba@rentandes.com' }[rol]
  const u = await usuarioPorCorreo(email, null, rol)
  await crearSesion(u.id)
  redirect('/')
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await usuarioActual()) redirect('/')
  const { error } = await searchParams
  const prueba = accesoPrueba()
  return (
    <main className="min-h-dvh grid place-items-center p-6 bg-[radial-gradient(120%_80%_at_0%_0%,var(--color-petroleo-500),var(--color-petroleo-800)_55%,var(--color-petroleo-900))]">
      <div className="w-full max-w-sm bg-superficie rounded-tarjeta shadow-elevada p-8 text-center aparecer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rentandes-icon.png" alt="" className="h-14 mx-auto" />
        <h1 className="mt-4 text-xl font-extrabold text-petroleo-800">Flota Rentandes</h1>
        <p className="text-sm text-tinta-suave mt-1">Centro de gestión de activos Rentandes</p>
        {error && <p className="mt-4 text-sm rounded-control bg-red-50 text-red-700 border border-red-200 px-3 py-2">{ERRORES[error] ?? 'No se pudo entrar.'}</p>}
        {googleConfigurado() ? (
          <a href="/api/auth/google" className="mt-6 flex items-center justify-center gap-2 h-11 rounded-control bg-menta-500 hover:bg-menta-400 text-petroleo-900 font-bold">
            Entrar con Google
          </a>
        ) : !prueba && <p className="mt-6 text-sm text-tinta-suave">Falta configurar el login con Google (GOOGLE_CLIENT_ID).</p>}
        <p className="text-xs text-tinta-tenue mt-3">Solo correos @rentandes.com.</p>
        {prueba && (
          <form action={entrarPrueba} className="mt-6 pt-5 border-t border-borde text-left">
            <p className="text-xs font-bold text-amber-700 mb-2">Acceso de prueba (solo en local)</p>
            <div className="grid grid-cols-3 gap-2">
              {([['admin', 'Admin'], ['gestor', 'Gestor'], ['lector', 'Lector']] as const).map(([r, t]) => (
                <button key={r} name="rol" value={r} className="h-9 rounded-control border border-borde-fuerte text-sm font-semibold hover:bg-fondo">{t}</button>
              ))}
            </div>
          </form>
        )}
      </div>
    </main>
  )
}
