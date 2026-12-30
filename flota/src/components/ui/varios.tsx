import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

// Encabezado de cada pantalla: titulo, descripcion y acciones a la derecha.
export function Encabezado({ titulo, descripcion, acciones }: { titulo: ReactNode; descripcion?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold text-petroleo-800">{titulo}</h1>
        {descripcion && <p className="text-sm text-tinta-suave mt-1">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  )
}

// Indicador (KPI): numero grande con su etiqueta y una franja del color del tema.
export function Indicador({ etiqueta, valor, icono: I, tono = 'petroleo', detalle }: {
  etiqueta: ReactNode; valor: ReactNode; icono?: LucideIcon; tono?: 'petroleo' | 'menta' | 'ambar' | 'azul' | 'rojo' | 'violeta'; detalle?: ReactNode
}) {
  const c = {
    petroleo: ['bg-petroleo-800', 'text-petroleo-800'], menta: ['bg-menta-500', 'text-menta-700'], ambar: ['bg-amber-500', 'text-amber-600'],
    azul: ['bg-blue-600', 'text-blue-700'], rojo: ['bg-red-600', 'text-red-600'], violeta: ['bg-violet-600', 'text-violet-700'],
  }[tono]
  return (
    <div className="relative overflow-hidden bg-superficie border border-borde rounded-tarjeta shadow-tarjeta px-4 py-3">
      <span className={cn('absolute inset-y-0 left-0 w-1', c[0])} />
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue truncate">{etiqueta}</p>
        {I && <I className={cn('size-4 opacity-70', c[1])} />}
      </div>
      <p className={cn('text-2xl font-extrabold leading-tight mt-0.5 font-titulo', c[1])}>{valor}</p>
      {detalle && <p className="text-xs text-tinta-tenue">{detalle}</p>}
    </div>
  )
}

export function Vacio({ icono: I, titulo, children }: { icono?: LucideIcon; titulo: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-12 px-4 border-2 border-dashed border-borde rounded-tarjeta">
      {I && <I className="size-8 text-tinta-tenue" />}
      <p className="font-semibold text-tinta">{titulo}</p>
      {children && <div className="text-sm text-tinta-suave max-w-md">{children}</div>}
    </div>
  )
}

// Fila etiqueta / valor (detalles de un registro).
export function Dato({ etiqueta, children, aviso }: { etiqueta: ReactNode; children: ReactNode; aviso?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-borde last:border-0">
      <span className="text-xs font-semibold text-tinta-tenue">{etiqueta}</span>
      <span className={cn('text-sm font-semibold text-right', aviso ? 'text-red-600' : 'text-tinta')}>{children}</span>
    </div>
  )
}

export function Aviso({ tono = 'info', children, className }: { tono?: 'info' | 'aviso' | 'peligro' | 'exito'; children: ReactNode; className?: string }) {
  const t = { info: 'bg-sky-50 text-sky-900 border-sky-200', aviso: 'bg-amber-50 text-amber-900 border-amber-200', peligro: 'bg-red-50 text-red-800 border-red-200', exito: 'bg-menta-50 text-menta-800 border-menta-200' }[tono]
  return <div className={cn('text-sm rounded-control border px-3 py-2', t, className)}>{children}</div>
}

// Pestanas tipo "pildora" para filtros.
export function Pildoras<T extends string>({ opciones, valor, onCambio }: { opciones: { valor: T; etiqueta: ReactNode }[]; valor: T; onCambio: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {opciones.map((o) => (
        <button key={o.valor} role="tab" aria-selected={valor === o.valor} onClick={() => onCambio(o.valor)}
          className={cn('h-8 px-3 rounded-full text-xs font-bold border transition-colors',
            valor === o.valor ? 'bg-petroleo-800 text-white border-petroleo-800' : 'bg-superficie text-tinta-suave border-borde hover:border-borde-fuerte')}>
          {o.etiqueta}
        </button>
      ))}
    </div>
  )
}
