import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Tarjeta({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('bg-superficie border border-borde rounded-tarjeta shadow-tarjeta', className)} {...p} />
}

export function TituloTarjeta({ titulo, detalle, accion, className }: { titulo: ReactNode; detalle?: ReactNode; accion?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-3 px-5 pt-4 pb-3', className)}>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-tinta">{titulo}</h3>
        {detalle && <p className="text-xs text-tinta-tenue mt-0.5">{detalle}</p>}
      </div>
      {accion}
    </div>
  )
}

// Seccion de una pantalla: titulo pequeno y contenido.
export function Seccion({ titulo, accion, children, className }: { titulo: ReactNode; accion?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('mt-6', className)}>
      <div className="flex items-center justify-between gap-3 mb-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-tinta-tenue">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  )
}
