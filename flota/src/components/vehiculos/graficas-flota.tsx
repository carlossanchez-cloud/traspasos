import { ChevronDown } from 'lucide-react'
import { ESTADOS_VEHICULO } from '@/server/db/schema'
import { estadoUI } from '@/lib/estados'

type V = { estado: string; ciudad: string; tipo_vehiculo: string }

// Flota por estado: una barra apilada con los colores de estado de toda la app.
export function BarraEstados({ vehiculos }: { vehiculos: V[] }) {
  const total = vehiculos.length || 1
  const filas = ESTADOS_VEHICULO.map((e) => ({ estado: e, n: vehiculos.filter((v) => v.estado === e).length }))
  return (
    <div className="bg-superficie border border-borde rounded-tarjeta shadow-tarjeta px-4 py-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-2">Flota por estado</p>
      <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-petroleo-50 gap-0.5">
        {filas.map(({ estado, n }) => n > 0 && (
          <div key={estado} title={`${estado}: ${n}`} className="h-full" style={{ width: `${(n / total) * 100}%`, background: estadoUI(estado).color }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        {filas.map(({ estado, n }) => (
          <div key={estado} className="flex items-center gap-1.5 text-xs">
            <span className="size-2.5 rounded-full" style={{ background: estadoUI(estado).color }} />
            <span className="text-tinta-suave">{estado}</span>
            <span className="font-bold text-tinta">{n}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Barras({ datos }: { datos: { etiqueta: string; n: number }[] }) {
  const max = Math.max(1, ...datos.map((d) => d.n))
  if (!datos.length) return <p className="text-xs text-tinta-tenue">Sin datos.</p>
  return (
    <div className="flex flex-col gap-2.5">
      {datos.map(({ etiqueta, n }) => (
        <div key={etiqueta} className="flex items-center gap-2" title={`${etiqueta}: ${n}`}>
          <span className="text-xs text-tinta-suave w-28 truncate shrink-0">{etiqueta}</span>
          <div className="flex-1 bg-petroleo-50 rounded-full h-2">
            <div className="bg-menta-600 h-2 rounded-full" style={{ width: `${(n / max) * 100}%` }} />
          </div>
          <span className="text-xs font-bold text-tinta w-6 text-right shrink-0">{n}</span>
        </div>
      ))}
    </div>
  )
}

function Desplegable({ titulo, datos }: { titulo: string; datos: { etiqueta: string; n: number }[] }) {
  return (
    <details className="group bg-superficie border border-borde rounded-tarjeta shadow-tarjeta self-start">
      <summary className="flex items-center justify-between gap-2 px-4 py-3 cursor-pointer list-none select-none [&::-webkit-details-marker]:hidden">
        <span className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">{titulo} <span className="normal-case font-semibold">({datos.length})</span></span>
        <ChevronDown className="size-4 text-tinta-tenue transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4"><Barras datos={datos} /></div>
    </details>
  )
}

export const contarPor = <T,>(filas: T[], clave: (x: T) => string) => {
  const c: Record<string, number> = {}
  for (const f of filas) c[clave(f)] = (c[clave(f)] || 0) + 1
  return Object.entries(c).map(([etiqueta, n]) => ({ etiqueta, n })).sort((a, b) => b.n - a.n)
}

export function GraficasFlota({ vehiculos }: { vehiculos: V[] }) {
  if (!vehiculos.length) return null
  return (
    <div className="grid md:grid-cols-2 gap-3 mb-5">
      <div className="md:col-span-2"><BarraEstados vehiculos={vehiculos} /></div>
      <Desplegable titulo="Vehículos por ciudad" datos={contarPor(vehiculos, (v) => v.ciudad)} />
      <Desplegable titulo="Vehículos por tipo" datos={contarPor(vehiculos, (v) => v.tipo_vehiculo)} />
    </div>
  )
}
