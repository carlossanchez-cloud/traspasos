'use client'
import { useMemo, useState } from 'react'
import { AlarmClock, Car, CheckCircle2, ClipboardList, FileWarning, Gauge, Timer, Users, Wrench } from 'lucide-react'
import { Selector } from '@/components/ui/campo'
import { Tarjeta, TituloTarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador } from '@/components/ui/varios'
import { BarraEstados, Barras, contarPor } from '@/components/vehiculos/graficas-flota'
import { kmAdicional, vigencia, type ParamKm } from '@/lib/dominio/gestionFlota'
import { MTO_ITEMS, itemPct } from '@/lib/dominio/maintenance'
import { prestamosPorMes } from '@/lib/dominio/informesCharts'
import { formatPct } from '@/lib/dominio/inventario'
import { daysDiff, todayISO } from '@/lib/dominio/format'

const hoy = todayISO()
const n = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
const horas = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 3600000
const prom = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function KpisVista({ vehiculos, historial, solicitudes, actas, param }: { vehiculos: any[]; historial: any[]; solicitudes: any[]; actas: any[]; param: ParamKm }) {
  const [gestor, setGestor] = useState('')
  const gestores = [...new Set([...historial.map((h) => h.admin_flota), ...solicitudes.map((s) => s.admin_flota)].filter(Boolean))].sort() as string[]
  const H = gestor ? historial.filter((h) => h.admin_flota === gestor) : historial
  const S = gestor ? solicitudes.filter((s) => s.admin_flota === gestor) : solicitudes
  const prestamos = H.filter((h) => h.tipo === 'Asignado')
  const kmActual = Object.fromEntries(vehiculos.map((v) => [v.placa, v.km_actual]))

  const k = useMemo(() => {
    const total = vehiculos.length || 1
    const cerrados = prestamos.filter((h) => h.fecha_devolucion_real)
    const resueltas = S.filter((s) => s.estado === 'Resuelta' && s.resuelta_at)
    return {
      disponibles: vehiculos.filter((v) => v.estado === 'Disponible').length / total,
      ocupacion: vehiculos.filter((v) => v.estado === 'Asignado' || v.estado.startsWith('En proceso')).length / total,
      taller: vehiculos.filter((v) => v.estado === 'Taller').length,
      activos: prestamos.filter((h) => !h.fecha_devolucion_real).length,
      vencidos: prestamos.filter((h) => !h.fecha_devolucion_real && h.fecha_fin && h.fecha_fin < hoy).length,
      diasProm: prom(cerrados.map((h) => Math.max(1, daysDiff(h.fecha_inicio, h.fecha_devolucion_real)))),
      respuesta: prom(resueltas.map((s) => horas(s.created_at, s.resuelta_at))),
      pendientes: S.filter((s) => s.estado === 'Pendiente').length,
      tercerizado: resueltas.length ? resueltas.filter((s) => s.tercerizado).length / resueltas.length : null,
      canceladas: S.filter((s) => s.estado === 'Cancelada').length,
      kmExtra: cerrados.reduce((s, h) => s + (kmAdicional(h, param).exceso ?? 0), 0),
      mto: vehiculos.filter((v) => MTO_ITEMS.some((i) => itemPct(i, v.mto_detalle, v.km_actual) >= 100)).length,
      docs: vehiculos.filter((v) => vigencia(v.soat) === 'vencido' || vigencia(v.rtm) === 'vencido').length,
      sinFirma: actas.filter((a) => !a.bloqueada).length,
    }
  }, [vehiculos, prestamos, S, actas, param])

  const porGestor = gestores.map((g) => {
    const p = historial.filter((h) => h.tipo === 'Asignado' && h.admin_flota === g)
    const c = p.filter((h) => h.fecha_devolucion_real)
    return {
      g, prestamos: p.length, activos: p.length - c.length, solicitudes: solicitudes.filter((s) => s.admin_flota === g).length,
      dias: prom(c.map((h) => Math.max(1, daysDiff(h.fecha_inicio, h.fecha_devolucion_real)))),
      km: c.reduce((s, h) => s + (kmAdicional(h, param, kmActual[h.placa]).exceso ?? 0), 0),
    }
  }).sort((a, b) => b.prestamos - a.prestamos)
  const meses = prestamosPorMes(prestamos)
  const maxMes = Math.max(1, ...meses.map((m) => m.n))

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="KPIs de flota" descripcion="Todas las métricas de la flota en un solo lugar, también por administrador de flota."
        acciones={<Selector value={gestor} onChange={(e) => setGestor(e.target.value)} className="w-auto" aria-label="Administrador de flota">
          <option value="">Todos los administradores</option>{gestores.map((g) => <option key={g}>{g}</option>)}
        </Selector>} />
      <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-2">Flota hoy</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Disponibilidad" valor={formatPct(k.disponibles)} icono={CheckCircle2} tono="menta" detalle={`${vehiculos.length} vehículos`} />
        <Indicador etiqueta="Ocupación" valor={formatPct(k.ocupacion)} icono={Car} tono="azul" detalle="asignados o en entrega/recepción" />
        <Indicador etiqueta="En taller" valor={k.taller} icono={Wrench} tono="ambar" />
        <Indicador etiqueta="Alertas" valor={k.mto + k.docs} icono={FileWarning} tono="rojo" detalle={`${k.mto} mantenimiento · ${k.docs} documentos`} />
      </div>
      <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-2">Servicio {gestor && `· ${gestor}`}</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Tiempo de respuesta" valor={k.respuesta == null ? '—' : `${n.format(k.respuesta)} h`} icono={Timer} detalle="de solicitud a asignación" />
        <Indicador etiqueta="Solicitudes pendientes" valor={k.pendientes} icono={ClipboardList} tono="ambar" detalle={`${k.canceladas} canceladas`} />
        <Indicador etiqueta="Préstamos activos" valor={k.activos} icono={Car} tono="azul" detalle={`${k.vencidos} pasados de la fecha de devolución`} />
        <Indicador etiqueta="Días promedio" valor={k.diasProm == null ? '—' : n.format(k.diasProm)} icono={AlarmClock} tono="violeta" detalle="por préstamo cerrado" />
        <Indicador etiqueta="Con tercerizado" valor={formatPct(k.tercerizado)} icono={Users} tono="rojo" detalle="de las solicitudes resueltas" />
        <Indicador etiqueta="Km adicionales" valor={n.format(k.kmExtra)} icono={Gauge} tono="ambar" detalle="en préstamos cerrados" />
        <Indicador etiqueta="Actas sin firma del cliente" valor={k.sinFirma} icono={FileWarning} tono="rojo" />
        <Indicador etiqueta="Préstamos totales" valor={prestamos.length} icono={ClipboardList} />
      </div>
      <div className="grid lg:grid-cols-3 gap-3 mb-4">
        <Tarjeta className="lg:col-span-2">
          <TituloTarjeta titulo="Préstamos por mes" detalle="Últimos 6 meses" />
          <div className="px-5 pb-5 flex items-end gap-3 h-40">
            {meses.map((m) => (
              <div key={m.label} className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-1">
                <span className="text-[11px] font-bold text-tinta">{m.n || ''}</span>
                <div className="w-full max-w-12 rounded-t-md bg-gradient-to-t from-petroleo-700 to-menta-500" style={{ height: `${(m.n / maxMes) * 75}%`, minHeight: m.n ? 4 : 0 }} />
                <span className="text-[10px] text-tinta-tenue text-center leading-tight">{m.label.replace(' de ', ' ')}</span>
              </div>
            ))}
          </div>
        </Tarjeta>
        <Tarjeta>
          <TituloTarjeta titulo="Estado de la flota" />
          <div className="px-5 pb-5"><BarraEstados vehiculos={vehiculos} /></div>
        </Tarjeta>
        <Tarjeta>
          <TituloTarjeta titulo="Solicitudes por ciudad" />
          <div className="px-5 pb-5"><Barras datos={contarPor(S, (s: any) => s.ciudad || 'Sin ciudad').slice(0, 8)} /></div>
        </Tarjeta>
        <Tarjeta className="lg:col-span-2">
          <TituloTarjeta titulo="Por administrador de flota" detalle="Préstamos en la app" />
          <div className="px-5 pb-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-[11px] font-bold uppercase tracking-wide text-tinta-tenue"><tr><th className="py-2">Administrador</th><th className="text-right">Solicitudes</th><th className="text-right">Préstamos</th><th className="text-right">Activos</th><th className="text-right">Días prom.</th><th className="text-right">Km adic.</th></tr></thead>
              <tbody>
                {porGestor.map((r) => (
                  <tr key={r.g} className={`border-t border-borde ${gestor === r.g ? 'bg-menta-50' : ''}`}>
                    <td className="py-2 font-semibold">{r.g}</td><td className="text-right tabular-nums">{r.solicitudes}</td><td className="text-right tabular-nums">{r.prestamos}</td>
                    <td className="text-right tabular-nums">{r.activos}</td><td className="text-right tabular-nums">{r.dias == null ? '—' : n.format(r.dias)}</td><td className="text-right tabular-nums">{n.format(r.km)}</td>
                  </tr>
                ))}
                {!porGestor.length && <tr><td colSpan={6} className="py-3 text-tinta-tenue">Sin datos todavía.</td></tr>}
              </tbody>
            </table>
          </div>
        </Tarjeta>
      </div>
    </div>
  )
}
