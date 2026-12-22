import { useAuth } from '../lib/AuthProvider'
import { MODULOS } from '../lib/navegacion'
import { Emblema } from '../components/Icono'
import Escena from '../components/login/Escena'

export default function Login() {
  const { signInWithGoogle } = useAuth()
  return (
    <div className="relative min-h-dvh bg-[#011614] flex flex-col">
      <Escena />

      <header className="relative z-10 px-6 pt-6 sm:px-10 sm:pt-8">
        <img src="/rentandes-logo-blanco.png" alt="rentandes" className="h-8 w-auto" />
      </header>

      <main className="relative z-10 flex-1 flex justify-center px-5 pt-[3vh] sm:pt-[6vh] pb-16">
        <section className="w-full max-w-sm h-fit rounded-[22px] bg-white shadow-[0_30px_80px_-20px_rgb(0_0_0/0.65)] px-8 py-9 text-center">
          <img src="/rentandes-icon.png" alt="" className="h-12 w-auto mx-auto mb-4" />
          <h1 className="text-2xl font-extrabold text-petroleo-800">Flota Rentandes</h1>
          <p className="text-sm text-slate-500 mt-1">Centro de gestión de activos Rentandes.</p>

          <ul aria-label="Módulos" className="mt-6 flex justify-center gap-2">
            {MODULOS.map((m) => (
              <li key={m.id} title={m.titulo}><Emblema icono={m.icono} tamano="sm" /></li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-400 mt-2">Sustitutos, inventario, flota, operaciones y recobros en un solo lugar.</p>

          <button onClick={signInWithGoogle}
            className="mt-6 w-full h-12 rounded-xl bg-menta-500 hover:bg-menta-400 text-petroleo-900 font-bold text-sm flex items-center justify-center gap-3 shadow-[0_10px_24px_-10px_rgb(0_215_156/0.9)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo-700">
            <span className="w-7 h-7 rounded-full bg-white grid place-items-center shadow-sm"><LogoGoogle /></span>
            Entrar con Google
          </button>
          <p className="text-xs text-slate-400 mt-4">Solo correos @rentandes.com.</p>
        </section>
      </main>
      <p className="absolute z-10 inset-x-0 bottom-3 text-center text-[11px] text-menta-50/40">© {new Date().getFullYear()} Rentandes · Renting de vehículos y maquinaria</p>
    </div>
  )
}

function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" className="w-4 h-4" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}
