import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check } from '@phosphor-icons/react'
import Marco from '../../components/Marco'
import { Emblema } from '../../components/Icono'
import { TIPOS_RECOBRO, tipoRecobro } from '../../lib/recobros'
import { EnConstruccion, FotoRecobro } from './Inicio'

// La página ocupa todo el alto de la ventana para que los accesos a los otros recobros queden abajo, cerca del borde
// (60px = barra superior en celular).
export const MARCO_RECOBRO = 'px-4 py-6 md:px-8 flex flex-col min-h-[calc(100dvh-60px)] lg:min-h-0'

// Accesos a los otros tipos de recobro, al pie de la página.
export function OtrosRecobros({ actual }) {
  const otros = TIPOS_RECOBRO.filter((x) => x.to !== actual)
  return (
    <nav aria-label="Otros recobros" className="mt-auto pt-10">
      <h2 className="mb-3 text-[15px] font-bold text-petroleo-800">Otros recobros</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {otros.map((o) => (
          <Link key={o.id} to={o.to}
            className="group panel flex items-center gap-3 p-3 transition-[box-shadow,border-color] hover:shadow-tarjeta hover:border-menta-500/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo-700">
            <Emblema icono={o.icono} tamano="sm" />
            <span className="flex-1 min-w-0 text-sm font-semibold text-petroleo-800 leading-snug">{o.corto}</span>
            <ArrowRight weight="bold" className="w-4 h-4 text-slate-400 group-hover:text-petroleo-700 transition-colors" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </nav>
  )
}

// Página de un tipo de recobro mientras se construye: foto grande con el título, lo que va a tener y acceso a los
// otros recobros.
export default function RecobroTipo({ ruta }) {
  const t = tipoRecobro(ruta)
  return (
    <Marco className={MARCO_RECOBRO}>
      <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col">
        <Link to="/recobros" className="self-start inline-flex items-center gap-1.5 h-9 -ml-2 px-2 mb-3 rounded-lg text-sm font-semibold text-slate-600 hover:text-petroleo-800 hover:bg-white/70 transition-colors">
          <ArrowLeft weight="bold" className="w-4 h-4" aria-hidden="true" /> Recobros
        </Link>

        <section className="panel overflow-hidden">
          {/* La foto va de fondo; el bloque crece con el texto (en celular el título ocupa más líneas). */}
          <div className="relative isolate min-h-56 sm:min-h-64 flex flex-col justify-end p-6 sm:p-8">
            <div className="absolute inset-0 -z-10">
              <FotoRecobro foto={t.foto} className="h-full"
                velo="bg-gradient-to-t from-petroleo-900/95 via-petroleo-900/70 to-petroleo-900/35 sm:bg-gradient-to-r sm:from-petroleo-900/95 sm:via-petroleo-900/85 sm:via-55% sm:to-petroleo-900/25" />
            </div>
            <Emblema icono={t.icono} tamano="lg" variante="menta" />
            <h1 className="mt-4 max-w-2xl text-2xl sm:text-[2rem] leading-tight font-extrabold tracking-tight text-white text-balance">{t.titulo}</h1>
            <p className="mt-2 max-w-xl text-[15px] text-white/85 text-pretty">{t.texto}</p>
          </div>

          <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[1fr_16rem]">
            <div>
              <h2 className="text-[15px] font-bold text-petroleo-800">Lo que vas a encontrar aquí</h2>
              <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
                {t.incluye.map((x) => (
                  <li key={x} className="flex items-center gap-3 px-4 py-3.5 text-sm text-slate-700">
                    <span className="grid place-items-center w-7 h-7 shrink-0 rounded-full bg-menta-50 text-menta-700 ring-1 ring-menta-200">
                      <Check weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <aside className="rounded-xl bg-slate-50 border border-slate-200 p-5 self-start">
              <EnConstruccion />
              <p className="mt-3 text-sm text-slate-600 text-pretty">Estamos preparando esta sección. Mientras tanto puedes revisar los otros tipos de recobro.</p>
              <Link to="/recobros" className="btn-secundario btn-sm mt-4 w-full">Ver todos los recobros</Link>
            </aside>
          </div>
        </section>

        <OtrosRecobros actual={ruta} />
      </div>
    </Marco>
  )
}
