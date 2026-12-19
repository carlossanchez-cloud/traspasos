import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type Tono = 'neutro' | 'marca' | 'exito' | 'aviso' | 'peligro' | 'info' | 'violeta'
const TONOS: Record<Tono, string> = {
  neutro: 'bg-petroleo-50 text-tinta-suave border-borde',
  marca: 'bg-petroleo-800 text-white border-petroleo-800',
  exito: 'bg-menta-50 text-menta-800 border-menta-200',
  aviso: 'bg-amber-50 text-amber-800 border-amber-200',
  peligro: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  violeta: 'bg-violet-50 text-violet-700 border-violet-200',
}

export function Etiqueta({ tono = 'neutro', children, className }: { tono?: Tono; children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap', TONOS[tono], className)}>{children}</span>
}
