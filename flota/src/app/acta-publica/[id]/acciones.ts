'use server'
import { revalidatePath } from 'next/cache'
import { ejecutar } from '@/server/accion'
import { firmarActaPublica } from '@/server/servicios/actas'

// Sin sesion: la "llave" es el id del acta (uuid aleatorio que solo tiene quien recibio el enlace).
export async function firmarActaPublicaAccion(id: string, fd: FormData) {
  return ejecutar(async () => { await firmarActaPublica(id, fd); revalidatePath('/', 'layout'); return undefined })
}
