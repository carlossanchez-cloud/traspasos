'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { FormRecobro, type Sugerencias } from '@/components/recobros/formulario'
import { numRecobro, type DatosRecobro } from '@/lib/dominio/recobros'
import { crearRecobroAccion } from '../acciones'

export function NuevoRecobro({ sugerencias, inicial }: { sugerencias: Sugerencias; inicial: Partial<DatosRecobro> }) {
  const router = useRouter()
  const { pendiente, correr } = useAccion()
  const guardar = async (d: DatosRecobro) => {
    const r = await correr(() => crearRecobroAccion(d), (x) => `Recobro ${numRecobro(x)} creado.`)
    if (r) router.push(`/recobros/${r.id}`)
  }
  return (
    <div className="max-w-4xl">
      <Link href="/recobros" className="inline-flex items-center gap-1 text-sm font-semibold text-tinta-suave hover:text-tinta mb-3"><ArrowLeft className="size-4" /> Recobros</Link>
      <Encabezado titulo="Nuevo recobro" descripcion="Lo que se le va a cobrar al cliente. Después podrás corregirlo: cada cambio queda guardado como versión." />
      <Tarjeta className="p-5">
        <FormRecobro inicial={inicial} sugerencias={sugerencias} onGuardar={guardar} onCancelar={() => router.push('/recobros')} pendiente={pendiente} textoGuardar="Crear recobro" />
      </Tarjeta>
    </div>
  )
}
