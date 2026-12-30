'use client'
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Entrada, Selector } from '@/components/ui/campo'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador } from '@/components/ui/varios'
import { GASTOS, GASTOS_FUENTE, depreciacionMes, totalDia, totalMes } from '@/lib/dominio/gastosSustitutos'
import { estadoUI } from '@/lib/estados'
import { cn } from '@/lib/cn'

// Gasto mensual de cada sustituto, en tabla como el Excel. La lista de vehículos sale de la flota; los gastos, del
// Excel de rentabilidad (src/lib/dominio/gastosSustitutos.ts). Solo consulta.
const num = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })
const pesos = (v: number | null | undefined) => (v == null ? '—' : num.format(v))

type Col = [string, string, (g: any) => number | null]
const COLS: Col[] = [
  ['poliza', 'Póliza', (g) => g.poliza],
  ['soat', 'SOAT', (g) => g.soat],
  ['rtm', 'RTM', (g) => g.rtm],
  ['impuesto', 'Impuesto', (g) => g.impuesto],
  ['parqueadero', 'Parq.', (g) => g.parqueadero],
  ['mtto', 'Mtto.', (g) => (g.mtto_anual == null ? null : g.mtto_anual / 12)],
  ['otros', 'Otros', (g) => g.otros],
]

// "COLORADO LS 2023 MT DIESEL…" → "COLORADO LS 2023": hasta el año, que es lo que se reconoce.
const referencia = (linea?: string) => {
  if (!linea) return null
  const m = linea.match(/^(.*?\b(19|20)\d{2})\b/)
  return (m ? m[1] : linea.split(' ').slice(0, 3).join(' ')).trim()
}

export function GastosVista({ vehiculos }: { vehiculos: { placa: string; modelo: string; estado: string; ciudad: string }[] }) {
  const [q, setQ] = useState('')
  const [ciudad, setCiudad] = useState('')
  const [orden, setOrden] = useState({ col: 'total', desc: true })
  const [abierta, setAbierta] = useState<string | null>(null)
  const [verFuera, setVerFuera] = useState(false)
  const { asignar, medir, mover, izq, der, visible } = useDesplazamiento()

  const { filas, fueraDeFlota, ciudades } = useMemo(() => {
    const porPlaca = new Map(GASTOS.map((g) => [g.placa, g]))
    const enFlota = new Set(vehiculos.map((v) => v.placa))
    const qq = q.trim().toLowerCase()
    const todas = vehiculos.map((v) => ({ ...v, g: porPlaca.get(v.placa) ?? null }))
    const lista = todas.filter((f) => (!ciudad || f.ciudad === ciudad) && (!qq || [f.placa, f.ciudad, f.g?.linea, f.modelo].some((x) => String(x || '').toLowerCase().includes(qq))))
    const clave = (f: any): any => {
      if (orden.col === 'placa') return f.placa
      if (orden.col === 'ciudad') return f.ciudad || ''
      if (!f.g) return -1
      if (orden.col === 'total') return totalMes(f.g)
      return COLS.find(([k]) => k === orden.col)![2](f.g) ?? -1
    }
    lista.sort((a, b) => {
      const x = clave(a), y = clave(b)
      const c = typeof x === 'string' ? x.localeCompare(y) : x - y
      return orden.desc ? -c : c
    })
    return { filas: lista, fueraDeFlota: GASTOS.filter((g) => !enFlota.has(g.placa)), ciudades: [...new Set(todas.map((f) => f.ciudad).filter(Boolean))].sort() }
  }, [vehiculos, q, ciudad, orden])

  const conGastos = filas.filter((f) => f.g)
  const suma = (fn: (g: any) => number | null) => conGastos.reduce((s, f) => s + (fn(f.g) || 0), 0)
  const sumaMes = suma(totalMes)
  const ordenar = (col: string) => setOrden((o) => ({ col, desc: o.col === col ? !o.desc : col !== 'placa' && col !== 'ciudad' }))
  const flecha = (col: string) => (orden.col === col ? (orden.desc ? ' ↓' : ' ↑') : '')
  const th = 'px-3 py-3 text-[11px] font-bold uppercase tracking-wide text-tinta-tenue whitespace-nowrap select-none cursor-pointer hover:text-tinta'

  return (
    <div className="max-w-7xl">
      <Encabezado titulo="Gastos de la flota" descripcion={`Gasto mensual por vehículo, en pesos. Fuente: ${GASTOS_FUENTE}.`} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <Indicador etiqueta="Total mes" valor={`$ ${pesos(sumaMes)}`} tono="menta" />
        <Indicador etiqueta="Total día" valor={`$ ${pesos(sumaMes / 30)}`} />
        <Indicador etiqueta="Vehículos con datos" valor={`${conGastos.length} / ${filas.length}`} tono="ambar" />
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
          <Entrada value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar placa o referencia…" className="pl-9" aria-label="Buscar" />
        </div>
        <Selector value={ciudad} onChange={(e) => setCiudad(e.target.value)} className="sm:w-52" aria-label="Ciudad">
          <option value="">Todas las ciudades</option>
          {ciudades.map((c) => <option key={c}>{c}</option>)}
        </Selector>
      </div>

      <Tarjeta ref={asignar} onScroll={medir} className="overflow-x-auto">
        <table className="w-full text-[13px] tabular-nums">
          <thead className="bg-fondo border-b border-borde">
            <tr>
              <th onClick={() => ordenar('placa')} className={cn(th, 'text-left sticky left-0 z-10 bg-fondo')}>Placa{flecha('placa')}</th>
              <th onClick={() => ordenar('ciudad')} className={cn(th, 'text-left')}>Ciudad{flecha('ciudad')}</th>
              <th className={cn(th, 'text-left cursor-default hover:text-tinta-tenue hidden md:table-cell')}>Referencia</th>
              <th onClick={() => ordenar('total')} className={cn(th, 'text-right text-petroleo-800 bg-menta-50')}>Total mes{flecha('total')}</th>
              <th className={cn(th, 'text-right cursor-default hidden sm:table-cell border-r border-borde')}>Día</th>
              {COLS.map(([k, l]) => <th key={k} onClick={() => ordenar(k)} title={k === 'mtto' ? 'Mantenimiento: proyección anual ÷ 12' : undefined} className={cn(th, 'text-right hidden xl:table-cell')}>{l}{flecha(k)}</th>)}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const g = f.g
              const abiertaEsta = abierta === f.placa
              return (
                <Fragment key={f.placa}>
                  <tr onClick={() => g && setAbierta(abiertaEsta ? null : f.placa)}
                    className={cn('border-b border-borde', g ? 'cursor-pointer hover:bg-fondo/70 xl:cursor-default' : 'text-tinta-tenue')}>
                    <td className="px-3 py-2.5 font-mono font-bold text-petroleo-800 whitespace-nowrap sticky left-0 z-10 bg-superficie">
                      <span className="inline-block size-2 rounded-full mr-2 align-middle" style={{ background: estadoUI(f.estado).color }} title={f.estado} />{f.placa}
                    </td>
                    <td className="px-3 py-2.5 text-tinta-suave whitespace-nowrap">{f.ciudad || '—'}</td>
                    <td className="px-3 py-2.5 text-tinta-suave hidden md:table-cell max-w-56 truncate" title={g?.linea}>{referencia(g?.linea) || f.modelo || '—'}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-tinta bg-menta-50/60 whitespace-nowrap">{g ? pesos(totalMes(g)) : <span className="text-xs font-normal text-amber-700">Sin datos</span>}</td>
                    <td className="px-3 py-2.5 text-right text-tinta-suave hidden sm:table-cell border-r border-borde">{g ? pesos(totalDia(g)) : ''}</td>
                    {COLS.map(([k, , fn]) => <td key={k} className="px-3 py-2.5 text-right text-tinta-suave hidden xl:table-cell">{g ? pesos(fn(g)) : ''}</td>)}
                  </tr>
                  {abiertaEsta && g && (
                    <tr className="xl:hidden bg-fondo border-b border-borde">
                      <td colSpan={12} className="px-3 py-3">
                        <p className="text-xs text-tinta-suave mb-2 md:hidden">{referencia(g.linea)}</p>
                        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5 text-xs">
                          {COLS.map(([k, l, fn]) => <div key={k} className="flex justify-between gap-2"><dt className="text-tinta-suave">{l}</dt><dd className="font-semibold text-tinta">{pesos(fn(g))}</dd></div>)}
                          <div className="flex justify-between gap-2 sm:hidden"><dt className="text-tinta-suave">Total día</dt><dd className="font-semibold text-tinta">{pesos(totalDia(g))}</dd></div>
                        </dl>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
          <tfoot className="bg-fondo border-t-2 border-borde font-bold text-tinta">
            <tr>
              <td className="px-3 py-3 sticky left-0 z-10 bg-fondo whitespace-nowrap">Total ({conGastos.length})</td>
              <td />
              <td className="hidden md:table-cell" />
              <td className="px-3 py-3 text-right bg-menta-100/70 whitespace-nowrap">{pesos(sumaMes)}</td>
              <td className="px-3 py-3 text-right hidden sm:table-cell border-r border-borde">{pesos(sumaMes / 30)}</td>
              {COLS.map(([k, , fn]) => <td key={k} className="px-3 py-3 text-right hidden xl:table-cell">{pesos(suma(fn))}</td>)}
            </tr>
          </tfoot>
        </table>
      </Tarjeta>
      {(izq || der) && visible && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 flex gap-1 bg-petroleo-900/90 text-white rounded-full p-1 shadow-elevada">
          <button onClick={() => mover(-1)} disabled={!izq} aria-label="Ver columnas de la izquierda" className="size-10 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-30"><ChevronLeft className="size-5" /></button>
          <button onClick={() => mover(1)} disabled={!der} aria-label="Ver columnas de la derecha" className="size-10 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-30"><ChevronRight className="size-5" /></button>
        </div>
      )}
      <p className="text-[11px] text-tinta-tenue mt-2 xl:hidden">Toca una fila para ver el detalle de sus gastos.</p>

      {fueraDeFlota.length > 0 && (
        <div className="mt-6">
          <button onClick={() => setVerFuera((v) => !v)} className="flex items-center gap-1 text-xs font-bold text-tinta-suave hover:text-tinta">
            <ChevronDown className={cn('size-4 transition-transform', verFuera && 'rotate-180')} /> {fueraDeFlota.length} placa(s) del Excel que no están en la flota de la app
          </button>
          {verFuera && (
            <Tarjeta className="mt-2 overflow-x-auto">
              <table className="w-full text-[13px] tabular-nums"><tbody>
                {fueraDeFlota.map((g) => (
                  <tr key={g.placa} className="border-b border-borde last:border-0">
                    <td className="px-3 py-2 font-mono font-bold text-tinta">{g.placa}</td>
                    <td className="px-3 py-2 text-tinta-suave">{referencia(g.linea)}</td>
                    <td className="px-3 py-2 text-right font-bold text-tinta">{pesos(totalMes(g))}</td>
                  </tr>
                ))}
              </tbody></table>
            </Tarjeta>
          )}
        </div>
      )}

      <p className="text-[11px] text-tinta-tenue mt-6 max-w-3xl">
        Total mes = póliza + SOAT + RTM + impuesto + parqueadero + mantenimiento (proyección anual ÷ 12) + otros, igual que el Excel.
        No incluye la depreciación (0,5 % mensual del valor del activo; para toda la flota serían $ {pesos(suma(depreciacionMes))} al mes) ni las movilizaciones.
      </p>
    </div>
  )
}

// Sabe si la tabla tiene columnas ocultas a los lados y si está a la vista; la mueve de a 60 % de su ancho.
function useDesplazamiento() {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [estado, setEstado] = useState({ izq: false, der: false, visible: false })
  const medir = useCallback(() => {
    if (!el) return
    setEstado((e) => ({ ...e, izq: el.scrollLeft > 2, der: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 }))
  }, [el])
  useEffect(() => {
    if (!el) return
    const ro = new ResizeObserver(medir); ro.observe(el)
    const io = new IntersectionObserver(([e]) => setEstado((s) => ({ ...s, visible: e.isIntersecting }))); io.observe(el)
    return () => { ro.disconnect(); io.disconnect() }
  }, [el, medir])
  const mover = (dir: number) => el?.scrollBy({ left: dir * el.clientWidth * 0.6, behavior: 'smooth' })
  return { asignar: setEl, medir, mover, ...estado }
}
