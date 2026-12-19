'use server'
import { revalidatePath } from 'next/cache'
import { permitir } from '@/server/auth/sesion'
import { ejecutar } from '@/server/accion'
import { crearActa, eliminarActa, guardarEstadoActual } from '@/server/servicios/actas'

export async function crearActaAccion(fd: FormData) {
  return ejecutar(async () => {
    const u = await permitir('admin', 'gestor')
    const a = await crearActa(fd, u)
    revalidatePath('/', 'layout')
    return { id: a.id }
  })
}

export async function eliminarActaAccion(id: string, motivo: string) {
  return ejecutar(async () => { const u = await permitir('admin'); await eliminarActa(id, motivo, u); revalidatePath('/', 'layout'); return undefined })
}

export async function guardarEstadoActualAccion(placa: string, fd: FormData) {
  return ejecutar(async () => { const u = await permitir('admin'); await guardarEstadoActual(placa, fd, u); revalidatePath('/', 'layout'); return undefined })
}
