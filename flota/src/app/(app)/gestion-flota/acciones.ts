'use server'
import { revalidatePath } from 'next/cache'
import { permitir } from '@/server/auth/sesion'
import { ejecutar } from '@/server/accion'
import { eliminarDocumento, guardarParametro, registrarMantenimiento, registrarRepuesto, subirDocumento } from '@/server/servicios/gestion-flota'

const listo = () => revalidatePath('/', 'layout')

export async function registrarMantenimientoAccion(fd: FormData) {
  return ejecutar(async () => { const u = await permitir('admin'); const id = await registrarMantenimiento(fd, u); listo(); return id })
}
export async function registrarRepuestoAccion(d: Record<string, any>) {
  return ejecutar(async () => { const u = await permitir('admin'); await registrarRepuesto(d, u); listo(); return undefined })
}
export async function subirDocumentoAccion(fd: FormData) {
  return ejecutar(async () => { const u = await permitir('admin'); await subirDocumento(fd, u); listo(); return undefined })
}
export async function eliminarDocumentoAccion(id: string) {
  return ejecutar(async () => { await permitir('admin'); await eliminarDocumento(id); listo(); return undefined })
}
export async function guardarParametroAccion(clave: 'km_adicional' | 'rentabilidad', valor: Record<string, unknown>) {
  return ejecutar(async () => { await permitir('admin'); await guardarParametro(clave, valor); listo(); return undefined })
}
