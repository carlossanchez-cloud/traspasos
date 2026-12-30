'use client'
import { useMemo, useState } from 'react'
import { CalendarRange, Percent, Settings2, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Campo, Entrada, Selector } from '@/components/ui/campo'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Aviso, Encabezado, Indicador } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { diasAsignado, rentabilidad } from '@/lib/dominio/gestionFlota'
import { GASTOS, totalMes } from '@/lib/dominio/gastosSustitutos'
import { formatCOP, formatPct } from '@/lib/dominio/inventario'
import { daysDiff, todayISO } from '@/lib/dominio/format'
import { estadoUI } from '@/lib/estados'
import { cn } from '@/lib/cn'
import { guardarParametroAccion } from '../acciones'

const hoy = todayISO()
const PERIODOS: Record<string, { etiqueta: string; desde: () => string }> = {
  mes: { etiqueta: 'Este mes', desde: () => hoy.slice(0, 8) + '01' },
  '3m': { etiqueta: 'Últimos 3 meses', desde: () => { const d = new Date(hoy + 'T00:00:00'); d.setMonth(d.getMonth() - 3); return d.toISOString().slice(0, 10) } },
  anio: { etiqueta: 'Este año', desde: () => hoy.slice(0, 4) + '-01-01' },
  '12m': { etiqueta: 'Últimos 12 meses', desde: () => { const d = new Date(hoy + 'T00:00:00'); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 10) } },
}

export function RentabilidadVista({ vehiculos, prestamos, mantenimientos, repuestos, tarifaDia }: { vehiculos: any[]; prestamos: any[]; mantenimientos: any[]; repuestos: any[]; tarifaDia: number }) {
  const { pendiente, correr } = useAccion()
  const [periodo, setPeriodo] = useState('mes')
  const [editando, setEditando] = useState(false)
  const desde = PERIODOS[periodo].desde()
  const dias = daysDiff(desde, hoy) + 1

  const filas = useMemo(() => {
    const enPeriodo = (f: string) => f >= desde && f <= hoy
    const gasto = new Map(GASTOS.map((g) => [g.placa, totalMes(g)]))
    const mto = new Map<string, number>()
    const sumar = (p: string, v: number) => mto.set(p, (mto.get(p) ?? 0) + v)
    for (const m of mantenimientos) if (enPeriodo(m.fecha)) sumar(m.placa, Number(m.costo_mano_obra) || 0)
    for (const r of repuestos) if (r.placa && enPeriodo(r.fecha)) sumar(r.placa, r.cantidad * r.valor_unitario)
    return vehiculos.map((v) => {
      const usado = diasAsignado(prestamos.filter((h) => h.placa === v.placa), desde, hoy)
      return { ...v, ...rentabilidad({ dias, diasUsado: usado, tarifaDia, gastoMes: gasto.get(v.placa) ?? null, mantenimiento: mto.get(v.placa) ?? 0 }), usado, sinGasto: !gasto.has(v.placa) }
    }).sort((a, b) => b.utilidad - a.utilidad)
  }, [vehiculos, prestamos, mantenimientos, repuestos, tarifaDia, desde, dias])

  const tot = filas.reduce((s, f) => ({ ingreso: s.ingreso + f.ingreso, costos: s.costos + f.costos, usado: s.usado + f.usado }), { ingreso: 0, costos: 0, usado: 0 })
  const maxAbs = Math.max(1, ...filas.map((f) => Math.abs(f.utilidad)))

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Rentabilidad por vehículo" descripcion="Lo que deja cada vehículo: ingreso por días prestado frente a sus gastos fijos y de mantenimiento."
        acciones={<>
          <Selector value={periodo} onChange={(e) => setPeriodo(e.target.value)} className="w-auto" aria-label="Periodo">{Object.entries(PERIODOS).map(([k, p]) => <option key={k} value={k}>{p.etiqueta}</option>)}</Selector>
          <Boton variante="secundario" onClick={() => setEditando(true)}><Settings2 className="size-4" /> Tarifa</Boton>
        </>} />
      <Aviso className="mb-4">El ingreso es un <strong>estimado</strong>: días prestado × tarifa de referencia de {formatCOP(tarifaDia)} por día. Los gastos fijos salen del Excel de gastos (prorrateados por día) y el mantenimiento de lo registrado en la app.</Aviso>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Ingreso estimado" valor={formatCOP(tot.ingreso)} icono={TrendingUp} tono="menta" />
        <Indicador etiqueta="Costos" valor={formatCOP(tot.costos)} icono={Wallet} tono="rojo" />
        <Indicador etiqueta="Utilidad" valor={formatCOP(tot.ingreso - tot.costos)} icono={tot.ingreso >= tot.costos ? TrendingUp : TrendingDown} tono={tot.ingreso >= tot.costos ? 'menta' : 'rojo'} detalle={`Margen ${formatPct(tot.ingreso ? (tot.ingreso - tot.costos) / tot.ingreso : null)}`} />
        <Indicador etiqueta="Ocupación de la flota" valor={formatPct(filas.length ? tot.usado / (filas.length * dias) : null)} icono={Percent} tono="azul" detalle={`${dias} días del periodo`} />
      </div>
      <Tarjeta className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-fondo border-b border-borde text-left text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">
            <tr><th className="px-4 py-3">Vehículo</th><th className="px-4 py-3 text-right">Ocupación</th><th className="px-4 py-3 text-right">Ingreso</th><th className="px-4 py-3 text-right hidden md:table-cell">Fijos</th><th className="px-4 py-3 text-right hidden md:table-cell">Mantenimiento</th><th className="px-4 py-3 text-right">Utilidad</th><th className="px-4 py-3 w-48 hidden lg:table-cell" /></tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.placa} className="border-b border-borde last:border-0">
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2 font-mono font-bold text-petroleo-800"><span className="size-2 rounded-full" style={{ background: estadoUI(f.estado).color }} />{f.placa}</span>
                  <span className="block text-[11px] text-tinta-tenue truncate max-w-48">{f.modelo}{f.sinGasto ? ' · sin gastos en el Excel' : ''}</span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatPct(f.ocupacion)}<span className="block text-[11px] text-tinta-tenue">{f.usado} d</span></td>
                <td className="px-4 py-3 text-right tabular-nums">{formatCOP(f.ingreso)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-tinta-suave hidden md:table-cell">{formatCOP(f.fijos)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-tinta-suave hidden md:table-cell">{formatCOP(f.mantenimiento)}</td>
                <td className={cn('px-4 py-3 text-right tabular-nums font-bold', f.utilidad >= 0 ? 'text-menta-700' : 'text-red-600')}>{formatCOP(f.utilidad)}</td>
                <td className="px-4 py-3 hidden lg:table-cell">
                  <div className="relative h-2 bg-petroleo-50 rounded-full">
                    <span className="absolute left-1/2 top-[-3px] bottom-[-3px] w-px bg-borde-fuerte" />
                    <span className={cn('absolute top-0 h-2 rounded-full', f.utilidad >= 0 ? 'bg-menta-500 left-1/2' : 'bg-red-500 right-1/2')} style={{ width: `${(Math.abs(f.utilidad) / maxAbs) * 50}%` }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>
      <p className="text-[11px] text-tinta-tenue mt-2 flex items-center gap-1"><CalendarRange className="size-3" /> Periodo: desde {desde} hasta hoy.</p>
      <Modal abierto={editando} onCerrar={() => setEditando(false)} titulo="Tarifa de referencia" descripcion="Valor por día con que se estima el ingreso de un vehículo prestado.">
        <form className="flex flex-col gap-3" onSubmit={async (e) => {
          e.preventDefault()
          if ((await correr(() => guardarParametroAccion('rentabilidad', { tarifa_dia: new FormData(e.currentTarget).get('tarifa_dia') }), 'Tarifa guardada.')) !== null) setEditando(false)
        }}>
          <Campo etiqueta="Tarifa diaria (COP)" htmlFor="t-dia"><Entrada id="t-dia" name="tarifa_dia" type="number" min={0} defaultValue={tarifaDia} required /></Campo>
          <div className="flex justify-end gap-2"><Boton type="button" variante="secundario" onClick={() => setEditando(false)}>Cancelar</Boton><Boton type="submit" cargando={pendiente}>Guardar</Boton></div>
        </form>
      </Modal>
    </div>
  )
}
