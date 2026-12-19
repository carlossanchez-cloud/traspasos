'use server'
import { revalidatePath } from 'next/cache'
import { permitir } from '@/server/auth/sesion'
import { ejecutar } from '@/server/accion'
import { crearInspeccion, eliminarInspeccion } from '@/server/servicios/inspecciones'

export async function crearInspeccionAccion(fd: FormData) {
  return ejecutar(async () => { const u = await permitir('admin', 'gestor'); const i = await crearInspeccion(fd, u); revalidatePath('/', 'layout'); return { id: i.id } })
}
export async function eliminarInspeccionAccion(id: string) {
  return ejecutar(async () => { await permitir('admin'); await eliminarInspeccion(id); revalidatePath('/', 'layout'); return undefined })
}
