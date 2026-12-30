'use client'
import { useState } from 'react'
import { Camera, ChevronDown } from 'lucide-react'
import { CHECK_ITEMS, SUB_ITEMS, ESTADO_COLOR, esNovedad, estadosParte } from '@/lib/dominio/actaChecklist'
import { cn } from '@/lib/cn'

// Checklist editable por grupos: cada parte se marca Bueno / Regular / Malo (o la vigencia del documento), con
// observacion si tiene novedad. Lo usan las actas y el estado actual del vehiculo.
export function ChecklistEditor({ checklist, setParte }: { checklist: any; setParte: (item: string, parte: string, campo: string, valor: string) => void }) {
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({})
  return (
    <div className="flex flex-col gap-2">
      {CHECK_ITEMS.map((item) => {
        const partes = SUB_ITEMS[item]
        const malas = partes.filter((p) => esNovedad(checklist[item].partes[p].estado)).length
        const abierto = abiertos[item]
        return (
          <div key={item} className={cn('rounded-control border overflow-hidden transition-shadow', abierto ? 'border-borde-fuerte shadow-tarjeta' : 'border-borde')}>
            <button type="button" onClick={() => setAbiertos((x) => ({ ...x, [item]: !x[item] }))}
              className="w-full flex items-center justify-between gap-2 px-4 py-3 bg-superficie hover:bg-fondo text-left">
              <span className="flex items-center gap-2 text-sm font-semibold text-tinta">
                {item}
                <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full', malas ? 'bg-amber-100 text-amber-800' : 'bg-petroleo-50 text-tinta-tenue')}>
                  {malas ? `${malas} con novedad` : `${partes.length} partes`}
                </span>
              </span>
              <ChevronDown className={cn('size-4 text-tinta-tenue transition-transform', abierto && 'rotate-180')} />
            </button>
            {abierto && (
              <div className="bg-fondo border-t border-borde px-4 divide-y divide-borde">
                {partes.map((p) => {
                  const e = checklist[item].partes[p]
                  return (
                    <div key={p} className="py-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-sm text-tinta">{p}</span>
                        <div className="flex flex-wrap gap-1">
                          {estadosParte(item).map((x) => (
                            <button key={x} type="button" onClick={() => setParte(item, p, 'estado', x)} aria-pressed={e.estado === x}
                              className={cn('text-xs font-bold h-8 px-2.5 rounded-md border transition-colors', e.estado === x ? ESTADO_COLOR[x] : 'bg-superficie border-borde text-tinta-suave hover:border-borde-fuerte')}>{x}</button>
                          ))}
                        </div>
                      </div>
                      {esNovedad(e.estado) && (
                        <input placeholder="¿Qué tiene? (ej.: rayón de 10 cm)" value={e.obs} onChange={(ev) => setParte(item, p, 'obs', ev.target.value)}
                          className="w-full mt-2 h-9 px-3 bg-superficie border border-borde rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-menta-500/40" />
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// Checklist de solo lectura (detalle del acta, vista publica y PDF).
export function ChecklistVista({ checklist }: { checklist: any }) {
  return (
    <div className="flex flex-col gap-2">
      {CHECK_ITEMS.map((item) => {
        const c = checklist?.[item]
        if (!c) return null
        const guardadas = Object.keys(c.partes || {})
        const partes = [...(SUB_ITEMS[item] || []).filter((p) => c.partes?.[p]), ...guardadas.filter((p) => !SUB_ITEMS[item]?.includes(p))]
        return (
          <div key={item} className="border-b border-borde pb-2 last:border-0" data-corte>
            <Fila etiqueta={item} e={c} />
            {partes.length > 0 && (
              <div className="ml-2 mt-1 pl-3 border-l-2 border-borde flex flex-col gap-1">
                {partes.map((p) => <Fila key={p} etiqueta={p} e={c.partes[p]} pequeno />)}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Fila({ etiqueta, e, pequeno }: { etiqueta: string; e: any; pequeno?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={pequeno ? 'text-xs text-tinta-suave' : 'text-sm font-semibold text-tinta'}>{etiqueta}</span>
      <span className={cn('inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border text-right', ESTADO_COLOR[e.estado])}>
        {e.estado}{e.obs ? ` — ${e.obs}` : ''}{e.foto && <Camera className="size-3" />}
      </span>
    </div>
  )
}
