'use server'
import { revalidatePath } from 'next/cache'
import { ejecutar } from '@/server/accion'
import { firmarInspeccionPublica } from '@/server/servicios/inspecciones'

// Sin sesión: la "llave" es el id de la inspección (uuid aleatorio que solo tiene quien recibió el enlace).
export async function firmarInspeccionPublicaAccion(id: string, fd: FormData) {
  return ejecutar(async () => { await firmarInspeccionPublica(id, fd); revalidatePath('/', 'layout'); return undefined })
}
