import 'server-only'
import { ErrorPermiso } from '@/server/auth/sesion'

// Resultado de una accion del servidor. Las pantallas muestran `error` tal cual: en produccion Next oculta el
// mensaje de un error lanzado, por eso las acciones no lanzan, devuelven esto.
export type Resultado<T = undefined> = { ok: true; datos: T } | { ok: false; error: string }

// Error de una regla del negocio, con un mensaje para la persona ("El vehiculo ya no esta disponible").
export class ErrorNegocio extends Error {}

export const falla = (mensaje: string): never => { throw new ErrorNegocio(mensaje) }

export async function ejecutar<T>(fn: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, datos: await fn() }
  } catch (e: any) {
    if (e instanceof ErrorNegocio || e instanceof ErrorPermiso) return { ok: false, error: e.message }
    // Next usa errores para redirect()/notFound(): se dejan pasar.
    if (typeof e?.digest === 'string' && e.digest.startsWith('NEXT_')) throw e
    const pg = e?.cause ?? e
    if (pg?.code === '23505') return { ok: false, error: 'Ya existe un registro con esos datos (por ejemplo, la misma placa).' }
    if (pg?.code === '23503') return { ok: false, error: 'Hay datos relacionados que no existen o que dependen de este registro.' }
    console.error(e)
    return { ok: false, error: 'Ocurrió un error inesperado. Intenta de nuevo.' }
  }
}

// Lee un FormData a un objeto simple (sin archivos). Los vacios quedan como null.
export function leerForm(fd: FormData) {
  const o: Record<string, string | null> = {}
  for (const [k, v] of fd.entries()) if (typeof v === 'string') o[k] = v.trim() === '' ? null : v.trim()
  return o
}
