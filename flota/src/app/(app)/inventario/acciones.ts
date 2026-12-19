'use server'
import { revalidatePath } from 'next/cache'
import { permitir } from '@/server/auth/sesion'
import { ejecutar } from '@/server/accion'
import { cambiarEstadoOferta, crearIngreso, editarIngreso, registrarOferta, registrarSalida } from '@/server/servicios/inventario'

const listo = () => revalidatePath('/inventario', 'layout')

export async function crearIngresoAccion(d: Record<string, any>) {
  return ejecutar(async () => { const u = await permitir('admin'); const id = await crearIngreso(d, u); listo(); return id })
}
export async function editarIngresoAccion(id: string, d: Record<string, any>) {
  return ejecutar(async () => { const u = await permitir('admin'); await editarIngreso(id, d, u); listo(); return undefined })
}
export async function registrarOfertaAccion(ingresoId: string, d: Record<string, any>) {
  return ejecutar(async () => { const u = await permitir('admin'); await registrarOferta(ingresoId, d, u); listo(); return undefined })
}
export async function cambiarEstadoOfertaAccion(id: string, estado: string) {
  return ejecutar(async () => { await permitir('admin'); await cambiarEstadoOferta(id, estado); listo(); return undefined })
}
export async function registrarSalidaAccion(ingresoId: string, d: Record<string, any>) {
  return ejecutar(async () => { const u = await permitir('admin'); await registrarSalida(ingresoId, d, u); listo(); return undefined })
}
