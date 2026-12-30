'use client'
import { useTransition } from 'react'
import { toast } from 'sonner'

type Res<T> = { ok: true; datos: T } | { ok: false; error: string }

// Ejecuta una accion del servidor mostrando el resultado: error en rojo o `exito` en verde. Devuelve los datos o
// null si fallo. `pendiente` sirve para el spinner del boton.
export function useAccion() {
  const [pendiente, iniciar] = useTransition()
  const correr = <T,>(fn: () => Promise<Res<T>>, exito?: string | ((d: T) => string)) =>
    new Promise<T | null>((listo) => {
      iniciar(async () => {
        try {
          const r = await fn()
          if (!r.ok) { toast.error(r.error); listo(null); return }
          if (exito) toast.success(typeof exito === 'function' ? exito(r.datos) : exito)
          listo(r.datos)
        } catch (e: any) {
          toast.error(e?.message?.includes('fetch') ? 'Sin conexión con el servidor.' : 'Ocurrió un error inesperado.')
          listo(null)
        }
      })
    })
  return { pendiente, correr }
}
