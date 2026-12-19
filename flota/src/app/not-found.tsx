import Link from 'next/link'
import { ArrowLeft, SearchX } from 'lucide-react'
import { estiloBoton } from '@/components/ui/boton'

export default function NoEncontrada() {
  return (
    <main className="min-h-dvh grid place-items-center p-6 bg-fondo">
      <div className="max-w-sm w-full bg-superficie border border-borde rounded-tarjeta shadow-tarjeta p-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rentandes-logo.png" alt="rentandes" className="h-6 w-auto mx-auto mb-6" />
        <div className="size-14 mx-auto rounded-2xl grid place-items-center bg-petroleo-50 text-petroleo-700 mb-4"><SearchX className="size-7" /></div>
        <p className="text-xl font-extrabold text-petroleo-800">Página no encontrada</p>
        <p className="text-sm text-tinta-suave mt-1.5 mb-6">El enlace no existe o ya no está disponible.</p>
        <Link href="/" className={estiloBoton({ variante: 'oscuro', tamano: 'sm' })}><ArrowLeft className="size-3.5" /> Volver al menú principal</Link>
      </div>
    </main>
  )
}
