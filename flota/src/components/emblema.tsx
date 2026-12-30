import { Icono } from '@/components/icono'
import { cn } from '@/lib/cn'

const TAM = { sm: 'size-7 rounded-lg [&_svg]:size-4', md: 'size-11 rounded-xl [&_svg]:size-6', lg: 'size-14 rounded-2xl [&_svg]:size-8' }

// Emblema de un módulo: placa petróleo con el ícono duotono (trazo blanco, relleno menta). Es la "marca" de cada
// módulo en el menú principal y en el menú lateral.
export function Emblema({ icono, tamano = 'md', className }: { icono: string; tamano?: keyof typeof TAM; className?: string }) {
  return (
    <span className={cn('grid place-items-center shrink-0 bg-gradient-to-br from-petroleo-500 to-petroleo-900 shadow-[0_2px_6px_-1px_rgb(0_34_31/0.45),inset_0_1px_0_rgb(255_255_255/0.12)]', TAM[tamano], className)}>
      <Icono nombre={icono} className="text-white [--duo:var(--color-menta-500)]" />
    </span>
  )
}
