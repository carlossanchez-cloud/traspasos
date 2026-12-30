import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { DownloadSimple, MagnifyingGlass } from '@phosphor-icons/react'
import { Encabezado } from '../components/ui'
import { formatDate, todayISO } from '../lib/format'
import Spinner from '../components/Spinner'
import InformesCharts from '../components/InformesCharts'

const FILTROS = ['Todos', 'Préstamos Activos', 'En Taller', 'Devueltos/Cerrados']

export default function Informes() {
  const [historial, setHistorial] = useState([])
  const [search, setSearch] = useState('')
  const [filtro, setFiltro] = useState('Todos')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('historial').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      setHistorial(data || []); setLoading(false)
    })
  }, [])

  const filtered = useMemo(() => historial.filter((h) => {
    const q = search.toLowerCase()
    const matchSearch = !q || h.placa.toLowerCase().includes(q) || (h.cliente || '').toLowerCase().includes(q)
    const isActive = !h.fecha_devolucion_real
    let matchFiltro = true
    if (filtro === 'Préstamos Activos') matchFiltro = isActive && h.tipo === 'Asignado'
    else if (filtro === 'En Taller') matchFiltro = isActive && h.tipo === 'Taller'
    else if (filtro === 'Devueltos/Cerrados') matchFiltro = !isActive
    return matchSearch && matchFiltro
  }), [historial, search, filtro])

  const exportCSV = () => {
    const headers = ['Estado', 'Placa', 'Tipo', 'Cliente/Ubicación', 'Admin Flota', 'Sustituyó A', 'Fecha Inicio', 'Fecha Devolución', 'Días', 'KM Inicio', 'KM Fin', 'Novedades Ingreso', 'Novedades Retorno']
    const rows = filtered.map((h) => {
      const isActive = !h.fecha_devolucion_real
      const estado = isActive ? (h.tipo === 'Taller' ? 'En Taller' : 'En Préstamo') : (h.tipo === 'Taller' ? 'Salió de Taller' : 'Devuelto')
      const dias = Math.ceil(Math.abs(new Date((h.fecha_devolucion_real || todayISO()) + 'T00:00:00') - new Date(h.fecha_inicio + 'T00:00:00')) / 86400000)
      return [estado, h.placa, h.tipo, h.cliente, h.admin_flota, h.placa_sustituida || 'N/A', formatDate(h.fecha_inicio),
        isActive ? 'Pendiente' : formatDate(h.fecha_devolucion_real), dias, h.km_inicio ?? '', isActive ? 'Pendiente' : (h.km_fin ?? ''),
        h.novedades_asignacion || 'Sin novedades', h.novedades_retorno || 'Sin novedades']
        .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')
    })
    const csv = [headers.join(';'), ...rows].join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `Informe_Flota_${todayISO()}.csv`
    link.click()
  }

  return (
    <div className="max-w-5xl mx-auto">
      <Encabezado icono="informes" titulo="Informes e historial" descripcion="Préstamos, devoluciones y paso por taller.">
        <button onClick={exportCSV} className="btn-secundario">
          <DownloadSimple weight="bold" className="w-4 h-4" aria-hidden="true" /> Exportar CSV
        </button>
      </Encabezado>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <MagnifyingGlass className="w-[18px] h-[18px] absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar placa o cliente..." aria-label="Buscar en el historial"
            className="campo pl-10" />
        </div>
        <select value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar" className="campo sm:w-48">
          {FILTROS.map((f) => <option key={f}>{f}</option>)}
        </select>
      </div>

      {!loading && <InformesCharts rows={filtered} />}

      {loading ? (
        <Spinner label="Cargando historial..." />
      ) : filtered.length === 0 ? (
        <p className="panel text-sm text-slate-500 py-10 text-center">Sin registros para este filtro.</p>
      ) : (
        <div className="panel overflow-x-auto mt-4">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-100">
              <tr>
                <th className="th">Placa</th><th className="th">Tipo</th><th className="th">Cliente/Ubicación</th>
                <th className="th">Inicio</th><th className="th">Devolución</th><th className="th">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-petroleo-800 whitespace-nowrap">{h.placa}</td>
                  <td className="px-4 py-3">{h.tipo}</td>
                  <td className="px-4 py-3">{h.cliente}</td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{formatDate(h.fecha_inicio)}</td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{h.fecha_devolucion_real ? formatDate(h.fecha_devolucion_real) : '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${h.fecha_devolucion_real ? 'text-slate-500' : 'text-emerald-800'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${h.fecha_devolucion_real ? 'bg-slate-400' : 'bg-emerald-500'}`} aria-hidden="true" />
                      {h.fecha_devolucion_real ? 'Cerrado' : 'Activo'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
