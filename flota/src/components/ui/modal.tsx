'use client'
import * as D from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

// Ventana sobre la pantalla. Escape y clic afuera la cierran, salvo `bloquear` (formularios largos o mientras se
// guarda, para no perder lo llenado).
export function Modal({ abierto, onCerrar, titulo, descripcion, children, ancho = 'md', bloquear, pie }: {
  abierto: boolean; onCerrar: () => void; titulo: ReactNode; descripcion?: ReactNode; children: ReactNode
  ancho?: 'md' | 'lg' | 'xl'; bloquear?: boolean; pie?: ReactNode
}) {
  return (
    <D.Root open={abierto} onOpenChange={(v) => { if (!v) onCerrar() }}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-petroleo-900/45 backdrop-blur-[2px] aparecer" />
        <D.Content
          onEscapeKeyDown={(e) => { if (bloquear) e.preventDefault() }}
          onPointerDownOutside={(e) => { if (bloquear) e.preventDefault() }}
          className={cn('fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-1.5rem)] max-h-[92dvh] flex flex-col bg-superficie rounded-tarjeta shadow-elevada aparecer',
            { md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[ancho])}>
          <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-borde">
            <div className="min-w-0">
              <D.Title className="font-bold text-tinta text-base">{titulo}</D.Title>
              {descripcion ? <D.Description className="text-xs text-tinta-tenue mt-0.5">{descripcion}</D.Description> : <D.Description className="sr-only">{String(titulo)}</D.Description>}
            </div>
            <D.Close aria-label="Cerrar" className="text-tinta-tenue hover:text-tinta rounded-md p-1 -m-1"><X className="size-5" /></D.Close>
          </div>
          <div className="px-5 py-4 overflow-y-auto">{children}</div>
          {pie && <div className="px-5 py-3 border-t border-borde flex flex-wrap justify-end gap-2">{pie}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
