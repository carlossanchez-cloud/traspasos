import { Link } from 'react-router-dom'
import { ArrowRight, Check } from '@phosphor-icons/react'
import Marco from '../../components/Marco'
import { Emblema } from '../../components/Icono'
import { Encabezado } from '../../components/ui'
import { INTRO_RECOBROS, TIPOS_RECOBRO } from '../../lib/recobros'
import { FOTOS } from './fotos'

// Inicio del módulo Recobros: una tarjeta por tipo de recobro, con su foto, lo que va a tener y el acceso.
export default function RecobrosInicio() {
  return (
    <Marco className="px-4 py-6 md:px-8">
      <div className="max-w-6xl mx-auto">
        <Encabezado icono="recobros" titulo="Recobros" descripcion={INTRO_RECOBROS} />
        <div className="grid gap-6 md:grid-cols-2">
          {TIPOS_RECOBRO.map((t) => <TarjetaRecobro key={t.id} tipo={t} />)}
        </div>
      </div>
    </Marco>
  )
}

// Foto con el velo petróleo de las tarjetas del menú principal, para que se vean de la misma familia.
export function FotoRecobro({ foto, className = '', velo = 'bg-gradient-to-t from-petroleo-900/70 via-petroleo-800/15 to-petroleo-800/5' }) {
  const f = FOTOS[foto]
  return (
    <div className={`relative overflow-hidden isolate bg-petroleo-800 ${className}`}>
      <img src={f.src} alt="" aria-hidden className={`absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ${f.pos}`} />
      <div aria-hidden className={`absolute inset-0 ${velo}`} />
    </div>
  )
}

export function EnConstruccion() {
  return <span className="inline-flex items-center h-7 px-2.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">En construcción</span>
}

export function Disponible() {
  return <span className="inline-flex items-center h-7 px-2.5 rounded-full text-xs font-bold bg-menta-50 text-menta-700 border border-menta-200">Disponible</span>
}

function TarjetaRecobro({ tipo }) {
  return (
    <Link to={tipo.to}
      className="group flex flex-col gap-2 p-2 rounded-[20px] border border-slate-300 bg-white shadow-tarjeta transition-[box-shadow,border-color] hover:shadow-elevada hover:border-menta-500/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo-700">
      <FotoRecobro foto={tipo.foto} className="h-48 rounded-xl" />
      <div className="flex-1 flex flex-col px-3 pb-3">
        <div className="flex items-start gap-3">
          <span className="relative z-10 rounded-[14px] ring-4 ring-white -mt-8"><Emblema icono={tipo.icono} /></span>
          <h2 className="pt-2 text-lg font-bold leading-snug text-petroleo-800 text-balance">{tipo.titulo}</h2>
        </div>
        <p className="mt-2 text-sm text-slate-600 text-pretty">{tipo.texto}</p>
        <ul className="mt-3 space-y-1.5">
          {tipo.incluye.map((x) => (
            <li key={x} className="flex items-start gap-2 text-[13px] text-slate-700">
              <Check weight="bold" className="w-4 h-4 mt-px shrink-0 text-menta-700" aria-hidden="true" />{x}
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-5 flex items-center justify-between gap-3">
          {tipo.listo ? <Disponible /> : <EnConstruccion />}
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-petroleo-700 group-hover:text-petroleo-900">
            Abrir <ArrowRight weight="bold" className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  )
}
