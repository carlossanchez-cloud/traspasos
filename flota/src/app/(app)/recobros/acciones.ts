'use server'
import { revalidatePath } from 'next/cache'
import { permitir } from '@/server/auth/sesion'
import { ejecutar } from '@/server/accion'
import { corregirRecobro, crearRecobro } from '@/server/servicios/recobros'

export async function crearRecobroAccion(d: Record<string, any>) {
  return ejecutar(async () => { const u = await permitir('admin', 'gestor'); const r = await crearRecobro(d, u); revalidatePath('/', 'layout'); return r })
}
export async function corregirRecobroAccion(id: string, base: number, d: Record<string, any>, nota: string) {
  return ejecutar(async () => { const u = await permitir('admin', 'gestor'); const v = await corregirRecobro(id, base, d, nota, u); revalidatePath('/', 'layout'); return v })
}
