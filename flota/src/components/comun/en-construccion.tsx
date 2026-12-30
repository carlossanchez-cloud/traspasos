import Link from 'next/link'
import { ArrowLeft, Hammer } from 'lucide-react'
import { Icono } from '@/components/icono'
import { estiloBoton } from '@/components/ui/boton'

export function EnConstruccion({ icono, titulo, texto, volver }: { icono: string; titulo: string; texto?: string; volver: { href: string; etiqueta: string } }) {
  return (
    <div className="max-w-lg mx-auto mt-6 bg-superficie border border-borde rounded-tarjeta shadow-tarjeta p-8 text-center">
      <div className="relative size-16 mx-auto mb-5">
        <div className="size-16 rounded-2xl grid place-items-center bg-menta-50 text-menta-700"><Icono nombre={icono} className="size-8" /></div>
        <span className="absolute -bottom-1.5 -right-1.5 size-7 rounded-full bg-amber-500 text-white grid place-items-center ring-4 ring-superficie"><Hammer className="size-3.5" /></span>
      </div>
      <p className="text-xl font-extrabold text-petroleo-800">{titulo}</p>
      {texto && <p className="text-sm text-tinta-suave mt-1.5">{texto}</p>}
      <p className="text-sm text-tinta-tenue mt-4 mb-6">Este módulo está en construcción. Muy pronto vas a poder usarlo desde aquí.</p>
      <Link href={volver.href} className={estiloBoton({ variante: 'oscuro', tamano: 'sm' })}><ArrowLeft className="size-3.5" /> {volver.etiqueta}</Link>
    </div>
  )
}
