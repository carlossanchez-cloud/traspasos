import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

const control = 'w-full rounded-control border border-borde bg-superficie px-3 text-base sm:text-sm text-tinta placeholder:text-tinta-tenue focus:outline-none focus:ring-2 focus:ring-menta-500/40 focus:border-menta-600 disabled:bg-fondo disabled:text-tinta-suave'

export const Entrada = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Entrada({ className, ...p }, ref) {
  return <input ref={ref} className={cn(control, 'h-10', className)} {...p} />
})

export const Selector = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Selector({ className, ...p }, ref) {
  return <select ref={ref} className={cn(control, 'h-10 pr-8', className)} {...p} />
})

export const Area = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Area({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(control, 'py-2 min-h-20', className)} {...p} />
})

// Etiqueta + control + ayuda. `htmlFor` enlaza la etiqueta con el control (accesible y clic en la etiqueta).
export function Campo({ etiqueta, htmlFor, ayuda, obligatorio, children, className }: {
  etiqueta: ReactNode; htmlFor?: string; ayuda?: ReactNode; obligatorio?: boolean; children: ReactNode; className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-xs font-semibold text-tinta-suave">
        {etiqueta}{obligatorio && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {ayuda && <p className="text-xs text-tinta-tenue">{ayuda}</p>}
    </div>
  )
}
