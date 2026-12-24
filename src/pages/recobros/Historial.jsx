import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CaretDown, CaretUp, ClockCounterClockwise, FilePdf, MagnifyingGlass, PencilSimpleLine, WarningCircle } from '@phosphor-icons/react'
import Marco from '../../components/Marco'
import Spinner, { ButtonSpinner } from '../../components/Spinner'
import { Encabezado } from '../../components/ui'
import { useNombre } from '../../lib/useNombre'
import { tipoRecobro } from '../../lib/recobros'
import { COP } from '../../lib/recobroCorrectivo'
import { agruparVersiones, fechaHora, filtrarHistorial, resumenBorrador } from '../../lib/historialRecobros'
import { cargarHistorial, descargarPdfGuardado } from './historialDatos'
import { MARCO_RECOBRO, NavRecobro, OtrosRecobros } from './Tipo'

// Historial de un tipo de recobro (paso SQL 32): todos los informes que el equipo descargó, con su PDF y sus
// versiones. Desde aquí se descarga el PDF tal cual se envió o se abre el informe en el formulario para corregirlo
// (al descargarlo otra vez queda como una versión nueva).

const nombrePdf = (v, numero) => `Informe_recobro_${String(v.placa || 'sin_placa').replace(/[^\w-]/g, '')}_N${numero}${v.version > 1 ? `_v${v.version}` : ''}.pdf`

export default function HistorialRecobros({ ruta }) {
  const t = tipoRecobro(ruta)
  const { correo } = useNombre()
  const navigate = useNavigate()
  const [estado, setEstado] = useState({ cargando: true })
  const [texto, setTexto] = useState('')
  const [soloMios, setSoloMios] = useState(false)
  const [abierto, setAbierto] = useState(null)
  const [bajando, setBajando] = useState(null)
  const [confirmar, setConfirmar] = useState(null)
  const [aviso, setAviso] = useState(null)
  const temporizador = useRef(null)

  const [recarga, setRecarga] = useState(0)
  useEffect(() => {
    let vivo = true
    cargarHistorial(t.id).then((r) => { if (vivo) setEstado(r) })
    return () => { vivo = false }
  }, [t.id, recarga])
  const reintentar = () => { setEstado({ cargando: true }); setRecarga((n) => n + 1) }
  useEffect(() => () => clearTimeout(temporizador.current), [])

  const grupos = useMemo(() => agruparVersiones(estado.filas), [estado.filas])
  const visibles = filtrarHistorial(grupos, texto, soloMios ? correo : '')

  async function bajar(v, numero) {
    setBajando(v.id)
    setAviso(null)
    const r = await descargarPdfGuardado(v.pdf_path, nombrePdf(v, numero))
    setBajando(null)
    if (r.error) setAviso(`No se pudo descargar el PDF: ${r.error}`)
  }

  // Abre la última versión en el formulario. Si hay otro informe a medias en el navegador, pide un segundo clic.
  function abrir(g) {
    let actual = null
    try { actual = JSON.parse(localStorage.getItem(t.borrador) || 'null') } catch { /* borrador dañado */ }
    if (actual && resumenBorrador(actual) && actual.informeId !== g.id && confirmar !== g.id) {
      setConfirmar(g.id)
      clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setConfirmar(null), 4000)
      return
    }
    localStorage.setItem(t.borrador, JSON.stringify({ ...g.ultima.datos, informeId: g.id }))
    navigate(`${t.to}/nuevo`)
  }

  return (
    <Marco className={MARCO_RECOBRO}>
      <div className="w-full max-w-6xl mx-auto flex-1 flex flex-col">
        <NavRecobro t={t} />
        <Encabezado icono={t.icono} titulo="Historial de recobros"
          descripcion={`${t.corto}: los informes que el equipo ha descargado, con su PDF. Quedan guardados aunque los haga otra persona.`} />

        {estado.cargando ? <Spinner label="Cargando el historial…" />
          : estado.faltaSql ? <FaltaSql />
          : estado.error ? (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <WarningCircle weight="bold" className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="flex-1">No se pudo cargar el historial: {estado.error}</span>
              <button type="button" className="btn-secundario btn-sm" onClick={reintentar}>Reintentar</button>
            </div>
          )
          : !grupos.length ? <SinInformes t={t} />
          : (
            <section className="panel overflow-hidden" aria-label="Informes guardados">
              <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4 sm:px-5">
                <label className="relative flex-1 basis-72">
                  <span className="sr-only">Buscar informes</span>
                  <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
                  <input className="campo pl-9" type="search" value={texto} onChange={(ev) => setTexto(ev.target.value)}
                    placeholder="Buscar por placa, cliente, proveedor, N.º o persona" />
                </label>
                <div role="group" aria-label="Qué informes ver" className="inline-flex gap-1 rounded-xl bg-slate-100 p-1">
                  {[['Todos', false], ['Los míos', true]].map(([et, v]) => (
                    <button key={et} type="button" aria-pressed={soloMios === v} onClick={() => setSoloMios(v)}
                      className={`h-8 px-3 rounded-lg text-sm font-semibold transition-colors ${soloMios === v ? 'bg-white text-petroleo-800 shadow-sm' : 'text-slate-600 hover:text-petroleo-800'}`}>{et}</button>
                  ))}
                </div>
                <span className="text-[13px] font-semibold text-slate-500 tabular-nums">
                  {visibles.length} {visibles.length === 1 ? 'informe' : 'informes'}
                </span>
              </div>
              {aviso && <p role="alert" className="border-b border-red-100 bg-red-50 px-5 py-2.5 text-[13px] font-medium text-red-700">{aviso}</p>}

              {!visibles.length ? (
                <p className="px-5 py-10 text-center text-sm text-slate-500">Ningún informe coincide con la búsqueda.</p>
              ) : (
                <>
                  {/* Computador: tabla. Celular: tarjetas. */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          {['N.º', 'Fecha', 'Placa', 'Cliente', 'Proveedor', 'Valor total', 'Hecho por', ''].map((c, i) => (
                            <th key={c || 'acciones'} scope="col" className={`px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.05em] text-slate-500 ${i === 5 ? 'text-right' : 'text-left'}`}>
                              {c || <span className="sr-only">Acciones</span>}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibles.map((g) => (
                          <Fragment key={g.id}>
                            <tr className="border-t border-slate-100 align-middle">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="font-extrabold text-petroleo-800 tabular-nums">{g.numero}</span>
                                {g.versiones.length > 1 && <Version g={g} abierto={abierto === g.id} alternar={() => setAbierto(abierto === g.id ? null : g.id)} />}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-slate-600 tabular-nums">{fechaHora(g.ultima.created_at)}</td>
                              <td className="px-4 py-3 font-bold text-petroleo-800 whitespace-nowrap">{g.ultima.placa || '—'}</td>
                              <td className="px-4 py-3 text-slate-700">{g.ultima.cliente || '—'}</td>
                              <td className="px-4 py-3 text-slate-700">{g.ultima.proveedor || '—'}</td>
                              <td className="px-4 py-3 text-right font-bold tabular-nums text-petroleo-800 whitespace-nowrap">{COP(g.ultima.valor_total)}</td>
                              <td className="px-4 py-3 text-slate-600">{g.ultima.creado_por_nombre || g.ultima.creado_por_email || '—'}</td>
                              <td className="px-4 py-3">
                                <Acciones t={t} g={g} bajando={bajando} confirmar={confirmar === g.id} bajar={bajar} abrir={abrir} />
                              </td>
                            </tr>
                            {abierto === g.id && (
                              <tr className="bg-slate-50/70">
                                <td colSpan={8} className="px-4 pb-4 pt-1"><Versiones g={g} bajando={bajando} bajar={bajar} /></td>
                              </tr>
                            )}
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul className="md:hidden divide-y divide-slate-100">
                    {visibles.map((g) => (
                      <li key={g.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[13px] text-slate-500">
                              N.º <span className="font-extrabold text-petroleo-800 tabular-nums">{g.numero}</span>
                              {g.versiones.length > 1 && <Version g={g} abierto={abierto === g.id} alternar={() => setAbierto(abierto === g.id ? null : g.id)} />}
                            </p>
                            <p className="mt-0.5 text-base font-bold text-petroleo-800">{g.ultima.placa || 'Sin placa'}</p>
                            <p className="text-sm text-slate-600">{[g.ultima.cliente, g.ultima.proveedor].filter(Boolean).join(' · ') || '—'}</p>
                          </div>
                          <p className="text-base font-extrabold tabular-nums text-petroleo-800 whitespace-nowrap">{COP(g.ultima.valor_total)}</p>
                        </div>
                        <p className="mt-1.5 text-[13px] text-slate-500">{fechaHora(g.ultima.created_at)} · {g.ultima.creado_por_nombre || g.ultima.creado_por_email}</p>
                        <div className="mt-3"><Acciones t={t} g={g} bajando={bajando} confirmar={confirmar === g.id} bajar={bajar} abrir={abrir} /></div>
                        {abierto === g.id && <div className="mt-3 rounded-xl bg-slate-50 p-3"><Versiones g={g} bajando={bajando} bajar={bajar} /></div>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}

        <OtrosRecobros actual={ruta} />
      </div>
    </Marco>
  )
}

function Version({ g, abierto, alternar }) {
  return (
    <button type="button" onClick={alternar} aria-expanded={abierto}
      className="ml-2 inline-flex items-center gap-1 h-6 px-2 rounded-full bg-petroleo-50 text-[11px] font-bold text-petroleo-700 ring-1 ring-petroleo-100 hover:bg-petroleo-100 align-middle">
      {g.versiones.length} versiones
      {abierto ? <CaretUp weight="bold" className="w-3 h-3" aria-hidden="true" /> : <CaretDown weight="bold" className="w-3 h-3" aria-hidden="true" />}
    </button>
  )
}

function Acciones({ t, g, bajando, confirmar, bajar, abrir }) {
  return (
    <div className="flex flex-wrap md:flex-nowrap items-center md:justify-end gap-2 whitespace-nowrap">
      <button type="button" className="btn-secundario btn-sm" onClick={() => bajar(g.ultima, g.numero)} disabled={bajando === g.ultima.id}
        aria-label={`Descargar el PDF del informe ${g.numero}`}>
        {bajando === g.ultima.id ? <ButtonSpinner /> : <FilePdf weight="bold" className="w-4 h-4" aria-hidden="true" />} PDF
      </button>
      {t.borrador && (
        <button type="button" className={confirmar ? 'btn-peligro btn-sm' : 'btn-secundario btn-sm'} onClick={() => abrir(g)}
          aria-label={confirmar ? undefined : `Abrir el informe ${g.numero} para corregirlo`}>
          <PencilSimpleLine weight="bold" className="w-4 h-4" aria-hidden="true" />
          {confirmar ? 'Reemplaza tu borrador. Clic otra vez' : 'Corregir'}
        </button>
      )}
    </div>
  )
}

function Versiones({ g, bajando, bajar }) {
  return (
    <ol className="space-y-1.5" aria-label={`Versiones del informe ${g.numero}`}>
      {g.versiones.map((v) => (
        <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-white px-3 py-2 text-[13px] ring-1 ring-slate-200">
          <span className="font-bold text-petroleo-800 w-20">Versión {v.version}</span>
          <span className="text-slate-600 tabular-nums">{fechaHora(v.created_at)}</span>
          <span className="text-slate-600 flex-1 min-w-32">{v.creado_por_nombre || v.creado_por_email}</span>
          <span className="font-bold tabular-nums text-petroleo-800">{COP(v.valor_total)}</span>
          <button type="button" onClick={() => bajar(v, g.numero)} disabled={bajando === v.id}
            className="inline-flex items-center gap-1 font-bold text-petroleo-700 underline underline-offset-2 hover:text-petroleo-900 disabled:opacity-50">
            {bajando === v.id ? <ButtonSpinner className="w-3.5 h-3.5" /> : <FilePdf weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />} PDF
          </button>
        </li>
      ))}
    </ol>
  )
}

function FaltaSql() {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
      <p className="font-bold mb-1">El historial todavía no está en la base de datos.</p>
      <p className="text-pretty">Falta que se corra el paso SQL <code>supabase/steps/32_historial_recobros.sql</code> (está en los pendientes de Carlos).
        Mientras tanto, los PDF se descargan normalmente, pero no quedan guardados aquí.</p>
    </div>
  )
}

function SinInformes({ t }) {
  return (
    <div className="panel flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid place-items-center w-12 h-12 rounded-xl bg-petroleo-50 text-petroleo-700 ring-1 ring-petroleo-100">
        <ClockCounterClockwise weight="bold" className="w-6 h-6" aria-hidden="true" />
      </span>
      <p className="text-base font-bold text-petroleo-800">Todavía no hay informes guardados</p>
      <p className="max-w-md text-sm text-slate-600 text-pretty">Cada vez que alguien descarga el PDF membreteado de un informe, queda guardado aquí con su PDF.</p>
      {t.listo && <Link to={`${t.to}/nuevo`} className="btn-primario mt-2">Crear informe de recobro</Link>}
    </div>
  )
}
