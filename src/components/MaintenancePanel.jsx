import { MTO_ITEMS, itemPct, overallMtoPct } from '../lib/maintenance'

export default function MaintenancePanel({ detalle, kmActual, onChange, readOnly }) {
  const set = (key, field, value) => onChange({
    ...detalle,
    [key]: { ...(detalle?.[key] || {}), [field]: value === '' ? '' : Number(value) },
  })

  const overall = overallMtoPct(detalle, kmActual)

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="subtitulo">Mantenimiento detallado</p>
        <span className={`text-xs font-bold ${overall >= 90 ? 'text-red-600' : overall >= 70 ? 'text-amber-600' : 'text-emerald-600'}`}>
          {overall}% desgaste general
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {MTO_ITEMS.map((item) => {
          const d = detalle?.[item.key] || {}
          const pct = itemPct(item, detalle, kmActual)
          return (
            <div key={item.key} className="border border-slate-200 rounded-xl px-4 py-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-semibold text-slate-800">{item.label} <span className="text-slate-500 font-normal">({Math.round(item.peso * 100)}%)</span></span>
                <span className="text-xs font-bold text-slate-600 tabular-nums">{pct}%</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs font-semibold text-slate-600">
                  KM último cambio
                  <input type="number" disabled={readOnly} value={d.km ?? ''} onChange={(e) => set(item.key, 'km', e.target.value)}
                    className="campo h-9 mt-1 px-3 text-sm font-normal tabular-nums" />
                </label>
                <label className="block text-xs font-semibold text-slate-600">
                  Frecuencia (km)
                  <input type="number" disabled={readOnly} value={d.frecuencia ?? item.defaultFrecuencia} onChange={(e) => set(item.key, 'frecuencia', e.target.value)}
                    className="campo h-9 mt-1 px-3 text-sm font-normal tabular-nums" />
                </label>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
