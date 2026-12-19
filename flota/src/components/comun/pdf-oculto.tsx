'use client'
import { useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { guardarPdf } from '@/lib/dominio/pdf'

// Genera un PDF de un documento que se dibuja fuera de la pantalla solo mientras se captura.
export function usePdf() {
  const ref = useRef<HTMLDivElement>(null)
  const [generando, setGenerando] = useState(false)
  const generar = async (nombre: string) => {
    setGenerando(true)
    try {
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      await guardarPdf(ref.current!, nombre.replace(/[^\w.-]+/g, '_'))
    } catch (e: any) {
      toast.error('No se pudo generar el PDF: ' + e.message)
    } finally {
      setGenerando(false)
    }
  }
  // Funcion (no componente) para que React no vuelva a montar el documento en cada render.
  const oculto = (children: ReactNode) => (generando ? (
    <div style={{ position: 'fixed', left: -10000, top: 0 }} aria-hidden="true"><div ref={ref}>{children}</div></div>
  ) : null)
  return { generando, generar, oculto }
}
