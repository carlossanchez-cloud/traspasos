import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export const estiloBoton = cva(
  'inline-flex items-center justify-center gap-2 font-semibold rounded-control transition-colors whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none select-none',
  {
    variants: {
      variante: {
        primario: 'bg-menta-600 text-white hover:bg-menta-700 shadow-sm',
        oscuro: 'bg-petroleo-800 text-white hover:bg-petroleo-700',
        secundario: 'bg-superficie text-tinta border border-borde-fuerte hover:bg-fondo',
        fantasma: 'text-tinta-suave hover:bg-petroleo-50 hover:text-tinta',
        peligro: 'bg-red-600 text-white hover:bg-red-700',
        peligroSuave: 'text-red-700 border border-red-200 bg-superficie hover:bg-red-50',
        aviso: 'bg-amber-500 text-white hover:bg-amber-600',
      },
      tamano: { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-12 px-5 text-base', icono: 'h-9 w-9' },
    },
    defaultVariants: { variante: 'primario', tamano: 'md' },
  },
)

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof estiloBoton> & { cargando?: boolean }

export const Boton = forwardRef<HTMLButtonElement, Props>(function Boton({ className, variante, tamano, cargando, children, disabled, ...p }, ref) {
  return (
    <button ref={ref} className={cn(estiloBoton({ variante, tamano }), className)} disabled={disabled || cargando} {...p}>
      {cargando && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
})
