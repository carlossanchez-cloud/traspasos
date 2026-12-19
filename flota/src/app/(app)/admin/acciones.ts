'use server'
import { revalidatePath } from 'next/cache'
import { permitir } from '@/server/auth/sesion'
import { ejecutar } from '@/server/accion'
import { agregarCiudad, eliminarCiudad } from '@/server/servicios/vehiculos'
import { cambiarRol } from '@/server/servicios/usuarios'
import type { Rol } from '@/server/db/schema'

export async function agregarCiudadAccion(nombre: string) {
  return ejecutar(async () => { await permitir('admin'); await agregarCiudad(nombre); revalidatePath('/', 'layout'); return undefined })
}
export async function eliminarCiudadAccion(nombre: string) {
  return ejecutar(async () => { await permitir('admin'); await eliminarCiudad(nombre); revalidatePath('/', 'layout'); return undefined })
}
export async function cambiarRolAccion(id: string, rol: Rol) {
  return ejecutar(async () => { const u = await permitir('admin'); const email = await cambiarRol(u, id, rol); revalidatePath('/admin'); return email })
}
