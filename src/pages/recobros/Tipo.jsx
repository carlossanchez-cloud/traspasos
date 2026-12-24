import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ClockCounterClockwise, FilePlus } from '@phosphor-icons/react'
import Marco from '../../components/Marco'
import { Emblema } from '../../components/Icono'
import { TIPOS_RECOBRO, tipoRecobro } from '../../lib/recobros'
import { contarInformes, resumenBorrador } from '../../lib/historialRecobros'
import { contarHistorial } from './historialDatos'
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

// Arriba de las páginas internas de un tipo: volver a su portada y pestañas «Nuevo informe» / «Historial».
export function NavRecobro({ t }) {
  const pestana = ({ isActive }) => `inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-sm font-semibold transition-colors ${isActive
    ? 'bg-petroleo-800 text-white shadow-sm' : 'text-slate-600 hover:text-petroleo-800 hover:bg-slate-100'}`
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <Link to={t.to} className="inline-flex items-center gap-1.5 h-9 -ml-2 px-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-petroleo-800 hover:bg-white/70 transition-colors">
        <ArrowLeft weight="bold" className="w-4 h-4" aria-hidden="true" /> {t.corto}
      </Link>
      <nav aria-label="Secciones del recobro" className="inline-flex gap-1 rounded-xl bg-white border border-slate-200 p-1 shadow-panel">
        {t.listo && <NavLink to={`${t.to}/nuevo`} className={pestana}><FilePlus weight="bold" className="w-4 h-4" aria-hidden="true" /> Nuevo informe</NavLink>}
        <NavLink to={`${t.to}/historial`} className={pestana}><ClockCounterClockwise weight="bold" className="w-4 h-4" aria-hidden="true" /> Historial</NavLink>
      </nav>
    </div>
  )
}

function leerBorrador(clave) {
  try { return clave ? resumenBorrador(JSON.parse(localStorage.getItem(clave) || 'null')) : null } catch { return null }
}

// Portada de un tipo de recobro: foto con el título y dos caminos, crear un informe o ver el historial.
export default function RecobroTipo({ ruta }) {
  const t = tipoRecobro(ruta)
  const [informes, setInformes] = useState(null)
  const borrador = leerBorrador(t.borrador)
  useEffect(() => {
    let vivo = true
    contarHistorial(t.id).then((r) => { if (vivo && r.filas) setInformes(contarInformes(r.filas)) })
    return () => { vivo = false }
  }, [t.id])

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

          <div className="grid gap-4 p-4 sm:p-6 md:grid-cols-2">
            <OpcionNuevo t={t} borrador={borrador} />
            <Opcion to={`${t.to}/historial`} icono={ClockCounterClockwise} titulo="Historial de recobros"
              texto="Todos los informes que el equipo ha descargado, con su PDF, para revisar qué se hizo y qué se le envió al cliente."
              detalle={informes === null ? null : informes === 0 ? 'Todavía no hay informes guardados' : `${informes} ${informes === 1 ? 'informe guardado' : 'informes guardados'}`}
              accion="Ver historial" />
          </div>
        </section>

        <OtrosRecobros actual={ruta} />
      </div>
    </Marco>
  )
}

function Opcion({ to, icono: IconoOpcion, titulo, texto, detalle, accion, principal }) {
  return (
    <Link to={to}
      className={`group flex flex-col gap-4 rounded-2xl border p-5 sm:p-6 transition-[box-shadow,border-color,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo-700 ${principal
        ? 'border-menta-400/70 bg-menta-50/50 hover:bg-menta-50 hover:shadow-tarjeta' : 'border-slate-200 bg-white hover:border-menta-500/60 hover:shadow-tarjeta'}`}>
      <span className="grid place-items-center w-11 h-11 rounded-xl bg-petroleo-800 text-menta-400 shadow-sm">
        <IconoOpcion weight="bold" className="w-5 h-5" aria-hidden="true" />
      </span>
      <span className="flex-1">
        <span className="block text-lg font-bold text-petroleo-800">{titulo}</span>
        <span className="mt-1 block text-sm text-slate-600 text-pretty">{texto}</span>
        {detalle && <span className="mt-3 block text-[13px] font-semibold text-petroleo-700 text-pretty">{detalle}</span>}
      </span>
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-petroleo-800">
        {accion} <ArrowRight weight="bold" className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  )
}

function OpcionNuevo({ t, borrador }) {
  if (t.listo) {
    return (
      <Opcion to={`${t.to}/nuevo`} icono={FilePlus} principal titulo="Crear informe de recobro"
        texto="Carga la cotización del taller, escoge qué se le cobra al cliente y descarga el PDF membreteado. Al descargarlo queda guardado en el historial."
        detalle={borrador && `Tienes un informe sin terminar${borrador.placa ? ` de la placa ${borrador.placa}` : ''}${borrador.lineas ? ` (${borrador.lineas} ${borrador.lineas === 1 ? 'línea' : 'líneas'})` : ''}.`}
        accion={borrador ? 'Continuar informe' : 'Crear informe'} />
    )
  }
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="grid place-items-center w-11 h-11 rounded-xl bg-slate-200 text-slate-500">
          <FilePlus weight="bold" className="w-5 h-5" aria-hidden="true" />
        </span>
        <EnConstruccion />
      </div>
      <div>
        <h2 className="text-lg font-bold text-petroleo-800">Crear informe de recobro</h2>
        <p className="mt-1 text-sm text-slate-600">Estamos preparando este formulario. Va a tener:</p>
        <ul className="mt-3 space-y-2">
          {t.incluye.map((x) => (
            <li key={x} className="flex items-start gap-2.5 text-sm text-slate-700">
              <Check weight="bold" className="w-4 h-4 mt-0.5 shrink-0 text-menta-700" aria-hidden="true" />
              {x}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
