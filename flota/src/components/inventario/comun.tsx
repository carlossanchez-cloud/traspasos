'use client'
import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { Etiqueta, type Tono } from '@/components/ui/etiqueta'
import { Area, Campo, Entrada, Selector } from '@/components/ui/campo'
import { Pildoras } from '@/components/ui/varios'
import { formatMeses, mesesEnInventario, semaforo } from '@/lib/dominio/inventario'
import type { CampoDef } from '@/lib/inventario-campos'
import { cn } from '@/lib/cn'

// Piezas compartidas por Resumen, Técnico y Comercial de Inventario.
const TONO_SEMAFORO: Record<string, Tono> = { emerald: 'exito', amber: 'aviso', red: 'peligro', slate: 'neutro' }

export function ChipMeses({ ing }: { ing: any }) {
  const m = mesesEnInventario(ing)
  return <Etiqueta tono={TONO_SEMAFORO[semaforo(ing.en_inventario ? m : null)]}>{formatMeses(m)}</Etiqueta>
}

export type FiltroInv = { vista: 'en' | 'salieron'; q: string; situacion: string; categoria: string; ciudad: string }

export function Filtros({ f, setF, ingresos, etiquetaSalieron = 'Ya salieron' }: { f: FiltroInv; setF: (f: FiltroInv) => void; ingresos: any[]; etiquetaSalieron?: string }) {
  const opciones = (k: string) => [...new Set(ingresos.map((i) => (k === 'categoria' ? i.activo?.categoria : i[k])).filter(Boolean))].sort() as string[]
  return (
    <div className="flex flex-col gap-3 mb-4">
      <Pildoras valor={f.vista} onCambio={(vista) => setF({ ...f, vista })} opciones={[
        { valor: 'en', etiqueta: `En inventario (${ingresos.filter((i) => i.en_inventario).length})` },
        { valor: 'salieron', etiqueta: `${etiquetaSalieron} (${ingresos.filter((i) => !i.en_inventario).length})` },
      ]} />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
        <div className="relative col-span-2">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
          <Entrada value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Buscar placa, marca, línea…" className="pl-9" aria-label="Buscar" />
        </div>
        {([['situacion', 'Estado'], ['categoria', 'Categoría'], ['ciudad', 'Ciudad']] as const).map(([k, l]) => (
          <Selector key={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-label={l}>
            <option value="">{l}: todas</option>
            {opciones(k).map((o) => <option key={o}>{o}</option>)}
          </Selector>
        ))}
      </div>
    </div>
  )
}

// Formulario genérico a partir de la lista de campos.
export function Campos({ campos, valores, set, listas = {} }: { campos: CampoDef[]; valores: Record<string, any>; set: (k: string, v: string) => void; listas?: Record<string, string[]> }) {
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {campos.map(([k, etiqueta, tipo, opts]) => {
        const v = valores[k] ?? ''
        const on = (e: { target: { value: string } }) => set(k, e.target.value)
        let control: ReactNode
        if (tipo === 'select' || tipo === 'docsel') {
          const lista = tipo === 'docsel' ? [['OK', 'OK'], ['NO', 'NO']] : opts ?? []
          control = (
            <Selector id={`c-${k}`} value={v} onChange={on}>
              <option value="">—</option>
              {lista.map((o) => (Array.isArray(o) ? <option key={String(o[0])} value={String(o[0])}>{o[1]}</option> : <option key={o}>{o}</option>))}
            </Selector>
          )
        } else if (tipo === 'area') {
          control = <Area id={`c-${k}`} value={v} onChange={on} rows={2} />
        } else {
          const listId = listas[k] ? `lista-${k}` : undefined
          control = (
            <>
              <Entrada id={`c-${k}`} value={v} onChange={on} list={listId} inputMode={tipo === 'num' || tipo === 'money' ? 'decimal' : undefined}
                type={tipo === 'date' ? 'date' : tipo === 'num' || tipo === 'money' ? 'number' : 'text'} step={tipo === 'num' ? 'any' : undefined} />
              {listId && <datalist id={listId}>{listas[k].map((o) => <option key={o} value={o} />)}</datalist>}
            </>
          )
        }
        return <Campo key={k} etiqueta={etiqueta} htmlFor={`c-${k}`} className={cn(tipo === 'area' && 'sm:col-span-2')}>{control}</Campo>
      })}
    </div>
  )
}

export function Bloque({ titulo, children, accion }: { titulo: ReactNode; children: ReactNode; accion?: ReactNode }) {
  return (
    <section className="mt-5 first:mt-0">
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">{titulo}</p>
        {accion}
      </div>
      {children}
    </section>
  )
}
