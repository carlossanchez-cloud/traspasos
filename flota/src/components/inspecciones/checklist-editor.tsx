'use client'
import { Entrada } from '@/components/ui/campo'
import { ESTADOS_ITEM, GRUPOS_INSPECCION, ITEMS_INSPECCION, type ChecklistInspeccion, type EstadoItem } from '@/lib/dominio/inspecciones'
import { cn } from '@/lib/cn'

const TONO: Record<EstadoItem, string> = {
  Bien: 'bg-menta-600 text-white border-menta-600', Novedad: 'bg-amber-500 text-white border-amber-500', 'No aplica': 'bg-petroleo-700 text-white border-petroleo-700',
}

export function ChecklistInspeccionEditor({ valor, onCambio }: { valor: ChecklistInspeccion; onCambio: (c: ChecklistInspeccion) => void }) {
  const set = (k: string, cambios: Partial<ChecklistInspeccion[string]>) => onCambio({ ...valor, [k]: { ...valor[k], ...cambios } })
  const pendientes = ITEMS_INSPECCION.filter((i) => !valor[i.key]?.estado)
  const marcarBien = () => onCambio(Object.fromEntries(ITEMS_INSPECCION.map((i) => [i.key, valor[i.key]?.estado ? valor[i.key] : { estado: 'Bien' as const }])))
  return (
    <div className="flex flex-col gap-5">
      {pendientes.length > 0 && (
        <button type="button" onClick={marcarBien} className="self-start text-xs font-bold text-menta-700 hover:underline">
          Marcar los {pendientes.length} pendientes como “Bien”
        </button>
      )}
      {GRUPOS_INSPECCION.map((g) => (
        <div key={g.titulo}>
          <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-2">{g.titulo}</p>
          <div className="flex flex-col divide-y divide-borde border border-borde rounded-control">
            {g.items.map((it) => {
              const v = valor[it.key] ?? { estado: '' }
              return (
                <div key={it.key} className="p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={cn('text-sm font-semibold', !v.estado && 'text-tinta-suave')}>{it.label}</span>
                    <div className="flex gap-1.5" role="radiogroup" aria-label={it.label}>
                      {ESTADOS_ITEM.map((e) => (
                        <button key={e} type="button" role="radio" aria-checked={v.estado === e} onClick={() => set(it.key, { estado: e })}
                          className={cn('h-8 px-3 rounded-full text-xs font-bold border transition-colors', v.estado === e ? TONO[e] : 'bg-superficie text-tinta-suave border-borde hover:border-borde-fuerte')}>
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                  {v.estado === 'Novedad' && (
                    <Entrada className="mt-2" aria-label={`Novedad de ${it.label}`} placeholder="¿Qué novedad tiene? (obligatorio)" value={v.obs ?? ''} onChange={(e) => set(it.key, { obs: e.target.value })} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
