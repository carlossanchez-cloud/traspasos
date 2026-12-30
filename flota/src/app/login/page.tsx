import { redirect } from 'next/navigation'
import { crearSesion, usuarioActual } from '@/server/auth/sesion'
import { usuarioPorCorreo } from '@/server/auth/usuarios'
import { googleConfigurado } from '@/server/auth/google'
import { problemaBase } from '@/server/db/estado'
import type { Rol } from '@/server/db/schema'

export const metadata = { title: 'Entrar' }

const ERRORES: Record<string, string> = {
  dominio: 'Solo pueden entrar correos @rentandes.com.',
  estado: 'El inicio de sesión venció. Intenta de nuevo.',
  google: 'Google no respondió. Intenta de nuevo.',
}

// Acceso de prueba: entra como un usuario de cada rol sin Google. Encendido en `npm run dev` (se apaga con
// DEV_LOGIN=0) y nunca en producción: la imagen Docker corre en modo producción, así que ahí no existe.
const accesoPrueba = () => process.env.NODE_ENV !== 'production' && process.env.DEV_LOGIN !== '0'

async function entrarPrueba(form: FormData) {
  'use server'
  if (!accesoPrueba() || (await problemaBase())) redirect('/login')
  const rol = form.get('rol') as Rol
  const email = { admin: 'alejandro.duenas@rentandes.com', gestor: 'gestor.prueba@rentandes.com', lector: 'lector.prueba@rentandes.com' }[rol]
  const u = await usuarioPorCorreo(email, null, rol)
  await crearSesion(u.id)
  redirect('/')
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const problema = await problemaBase()
  if (problema) return <BaseNoLista problema={problema} />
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

// Cuando la base de datos no responde o no tiene tablas: qué hacer, en palabras.
function BaseNoLista({ problema }: { problema: 'apagada' | 'sin_tablas' }) {
  const pasos = problema === 'apagada'
    ? [['Detén la app (Ctrl + C) en PowerShell.', ''], ['Arráncala con la base incluida (no necesita Docker):', 'npm run local'], ['Recarga esta página.', '']]
    : [['En PowerShell, dentro de la carpeta flota:', 'npm run db:migrate'], ['Carga los datos de prueba:', 'npm run db:seed'], ['Recarga esta página.', '']]
  return (
    <main className="min-h-dvh grid place-items-center p-6 bg-[radial-gradient(120%_80%_at_0%_0%,var(--color-petroleo-500),var(--color-petroleo-800)_55%,var(--color-petroleo-900))]">
      <div className="w-full max-w-md bg-superficie rounded-tarjeta shadow-elevada p-8 aparecer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rentandes-icon.png" alt="" className="h-12 mx-auto" />
        <h1 className="mt-4 text-lg font-extrabold text-petroleo-800 text-center">
          {problema === 'apagada' ? 'La base de datos no está encendida' : 'A la base de datos le faltan las tablas'}
        </h1>
        <p className="text-sm text-tinta-suave mt-1 text-center">La app está bien; solo falta esto para poder entrar.</p>
        <ol className="mt-5 flex flex-col gap-3">
          {pasos.map(([t, c], i) => (
            <li key={i} className="flex gap-3">
              <span className="size-6 shrink-0 rounded-full bg-petroleo-800 text-white grid place-items-center text-xs font-bold">{i + 1}</span>
              <div className="text-sm text-tinta">{t}{c && (c.startsWith('docker') || c.startsWith('npm')
                ? <code className="block mt-1 px-2 py-1 rounded bg-fondo border border-borde font-mono text-xs">{c}</code> : <> {c}</>)}</div>
            </li>
          ))}
        </ol>
        {problema === 'apagada' && <p className="mt-5 pt-4 border-t border-borde text-xs text-tinta-tenue">¿Usas Docker? Abre Docker Desktop, corre <code className="font-mono">docker compose up -d db</code> y luego <code className="font-mono">npm run dev</code>.</p>}
      </div>
    </main>
  )
}
