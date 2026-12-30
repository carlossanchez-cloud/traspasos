import { notFound } from 'next/navigation'
import { exigirUsuario } from '@/server/auth/sesion'
import { recobroConVersiones, sugerenciasRecobro } from '@/server/servicios/recobros'
import { plano } from '@/lib/plano'
import { numRecobro } from '@/lib/dominio/recobros'
import { DetalleRecobro } from './vista'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const r = await recobroConVersiones((await params).id)
  return { title: r ? numRecobro(r.recobro) : 'Recobro' }
}

export default async function PaginaRecobro({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> }) {
  const u = await exigirUsuario()
  const r = await recobroConVersiones((await params).id)
  if (!r) notFound()
  const puedeEditar = u.rol !== 'lector'
  return <DetalleRecobro recobro={plano(r.recobro)} versiones={plano(r.versiones)} verVersion={Number((await searchParams).v) || null}
    puedeEditar={puedeEditar} sugerencias={puedeEditar ? await sugerenciasRecobro() : { clientes: [], placas: [], responsables: [] }} />
}
