'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarRange, CheckCircle2, Download, History, Search, Timer, Wrench } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Entrada } from '@/components/ui/campo'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Tarjeta, TituloTarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Pildoras, Vacio } from '@/components/ui/varios'
import { Barras } from '@/components/vehiculos/graficas-flota'
import { prestamosPorMes, rankBy } from '@/lib/dominio/informesCharts'
import { daysDiff, formatDate, formatKM, todayISO } from '@/lib/dominio/format'

type Filtro = 'todos' | 'prestamos' | 'taller' | 'cerrados'
const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const dias = (h: any) => Math.max(1, daysDiff(h.fecha_inicio, h.fecha_devolucion_real || todayISO()) + 1)

export function InformesVista({ filas }: { filas: any[] }) {
  const [buscar, setBuscar] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')

  const lista = useMemo(() => {
    const q = normal(buscar.trim())
    return filas.filter((h) => {
      const activo = !h.fecha_devolucion_real
      const ok = filtro === 'todos' || (filtro === 'prestamos' && activo && h.tipo === 'Asignado') || (filtro === 'taller' && activo && h.tipo === 'Taller') || (filtro === 'cerrados' && !activo)
      return ok && (!q || [h.placa, h.cliente, h.admin_flota].some((x) => x && normal(x).includes(q)))
    })
  }, [filas, buscar, filtro])

  const prestamos = lista.filter((h) => h.tipo === 'Asignado')
  const activos = lista.filter((h) => !h.fecha_devolucion_real)
  const cerrados = prestamos.filter((h) => h.fecha_devolucion_real)
  const promedio = cerrados.length ? Math.round(cerrados.reduce((s, h) => s + dias(h), 0) / cerrados.length) : 0
  const meses = prestamosPorMes(prestamos)

  const exportar = () => {
    const cab = ['Estado', 'Placa', 'Tipo', 'Cliente/Ubicación', 'Admin flota', 'Sustituyó a', 'Inicio', 'Devolución', 'Días', 'KM inicio', 'KM fin', 'Novedades ingreso', 'Novedades retorno']
    const filasCsv = lista.map((h) => {
      const activo = !h.fecha_devolucion_real
      const estado = activo ? (h.tipo === 'Taller' ? 'En taller' : 'En préstamo') : (h.tipo === 'Taller' ? 'Salió de taller' : 'Devuelto')
      return [estado, h.placa, h.tipo, h.cliente, h.admin_flota, h.placa_sustituida || 'N/A', formatDate(h.fecha_inicio), activo ? 'Pendiente' : formatDate(h.fecha_devolucion_real),
        dias(h), h.km_inicio ?? '', activo ? 'Pendiente' : h.km_fin ?? '', h.novedades_asignacion || 'Sin novedades', h.novedades_retorno || 'Sin novedades']
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')
    })
    const blob = new Blob(['\ufeff' + [cab.join(';'), ...filasCsv].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `Informe_Flota_${todayISO()}.csv`
    a.click()
  }

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Informes e historial" descripcion="Préstamos, devoluciones y paso por taller de toda la flota."
        acciones={<Boton variante="secundario" onClick={exportar} disabled={!lista.length}><Download className="size-4" /> Exportar CSV</Boton>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Préstamos" valor={prestamos.length} icono={History} />
        <Indicador etiqueta="Activos hoy" valor={activos.length} icono={Timer} tono="azul" />
        <Indicador etiqueta="Cerrados" valor={lista.length - activos.length} icono={CheckCircle2} tono="menta" />
        <Indicador etiqueta="Días promedio" valor={promedio || '—'} icono={CalendarRange} tono="ambar" detalle="por préstamo cerrado" />
      </div>

      <div className="flex flex-col lg:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
          <Entrada value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar placa, cliente o administrador…" className="pl-9" aria-label="Buscar" />
        </div>
        <Pildoras valor={filtro} onCambio={setFiltro} opciones={[
          { valor: 'todos', etiqueta: 'Todos' }, { valor: 'prestamos', etiqueta: 'Préstamos activos' },
          { valor: 'taller', etiqueta: 'En taller' }, { valor: 'cerrados', etiqueta: 'Devueltos / cerrados' },
        ]} />
      </div>

      {lista.length > 0 && (
        <div className="grid lg:grid-cols-3 gap-3 mb-4">
          <Tarjeta>
            <TituloTarjeta titulo="Préstamos por mes" detalle="Últimos 6 meses" />
            <div className="px-5 pb-5 flex items-end gap-2 h-36">
              {meses.map(({ label, n }) => {
                const max = Math.max(1, ...meses.map((m) => m.n))
                return (
                  <div key={label} className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-1" title={`${label}: ${n}`}>
                    <span className="text-[11px] font-bold text-tinta">{n || ''}</span>
                    <div className="w-full max-w-10 rounded-t-md bg-gradient-to-t from-petroleo-700 to-menta-500" style={{ height: `${(n / max) * 75}%`, minHeight: n ? 4 : 0 }} />
                    <span className="text-[10px] leading-tight text-center text-tinta-tenue">{label.replace(' de ', ' ')}</span>
                  </div>
                )
              })}
            </div>
          </Tarjeta>
          <Tarjeta>
            <TituloTarjeta titulo="Top clientes" detalle="Por número de préstamos" />
            <div className="px-5 pb-5"><Barras datos={rankBy(prestamos, 'cliente').slice(0, 6).map((r) => ({ etiqueta: r.label, n: r.n }))} /></div>
          </Tarjeta>
          <Tarjeta>
            <TituloTarjeta titulo="Vehículos más usados" detalle="Préstamos y paso por taller" />
            <div className="px-5 pb-5"><Barras datos={rankBy(lista, 'placa').slice(0, 6).map((r) => ({ etiqueta: r.label, n: r.n }))} /></div>
          </Tarjeta>
        </div>
      )}

      {lista.length === 0 ? (
        <Vacio icono={History} titulo="Sin registros para este filtro">El historial se llena solo cuando un vehículo se asigna o entra a taller.</Vacio>
      ) : (
        <Tarjeta className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-fondo border-b border-borde">
              <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">
                <th className="px-4 py-3">Placa</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Cliente / ubicación</th>
                <th className="px-4 py-3 hidden md:table-cell">Admin. flota</th><th className="px-4 py-3">Inicio</th><th className="px-4 py-3">Devolución</th>
                <th className="px-4 py-3 text-right">Días</th><th className="px-4 py-3 hidden lg:table-cell text-right">Km recorridos</th><th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((h) => (
                <tr key={h.id} className="border-b border-borde last:border-0 hover:bg-fondo/60">
                  <td className="px-4 py-3 font-mono font-bold text-petroleo-800"><Link href={`/sustitutos?buscar=${h.placa}`} className="hover:underline">{h.placa}</Link></td>
                  <td className="px-4 py-3">{h.tipo === 'Taller' ? <span className="inline-flex items-center gap-1 text-amber-700"><Wrench className="size-3.5" /> Taller</span> : 'Préstamo'}</td>
                  <td className="px-4 py-3 max-w-56 truncate" title={h.cliente}>{h.cliente || '—'}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-tinta-suave">{h.admin_flota || '—'}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(h.fecha_inicio)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{h.fecha_devolucion_real ? formatDate(h.fecha_devolucion_real) : '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{dias(h)}</td>
                  <td className="px-4 py-3 hidden lg:table-cell text-right tabular-nums">{h.km_fin != null && h.km_inicio != null ? formatKM(h.km_fin - h.km_inicio) : '—'}</td>
                  <td className="px-4 py-3">{h.fecha_devolucion_real ? <Etiqueta tono="exito">Cerrado</Etiqueta> : <Etiqueta tono="info">Activo</Etiqueta>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>
      )}
    </div>
  )
}
