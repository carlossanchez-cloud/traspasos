'use client'
import { useEffect, useRef, useState } from 'react'

// Recuadro de firma con dedo o mouse; entrega un PNG como File. El lienzo se ajusta al tamano mostrado (y a la
// densidad de la pantalla) para que el trazo quede donde toca el dedo.
export function FirmaPad({ onChange, etiqueta = 'Firma aquí (dedo o mouse)' }: { onChange: (f: File | null) => void; etiqueta?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const dibujando = useRef(false)
  const [vacio, setVacio] = useState(true)

  useEffect(() => {
    const c = ref.current!
    const ajustar = () => {
      const r = c.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1
      c.width = r.width * dpr; c.height = r.height * dpr
      c.getContext('2d')!.scale(dpr, dpr)
    }
    ajustar()
    window.addEventListener('resize', ajustar)
    return () => window.removeEventListener('resize', ajustar)
  }, [])

  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const inicio = (e: React.PointerEvent) => {
    e.preventDefault(); ref.current!.setPointerCapture(e.pointerId); dibujando.current = true
    const ctx = ref.current!.getContext('2d')!; const { x, y } = pos(e); ctx.beginPath(); ctx.moveTo(x, y)
  }
  const mover = (e: React.PointerEvent) => {
    if (!dibujando.current) return
    const ctx = ref.current!.getContext('2d')!; const { x, y } = pos(e)
    ctx.lineTo(x, y); ctx.strokeStyle = '#0b2b29'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke()
    if (vacio) setVacio(false)
  }
  const fin = () => {
    if (!dibujando.current) return
    dibujando.current = false
    ref.current!.toBlob((b) => b && onChange(new File([b], 'firma.png', { type: 'image/png' })), 'image/png')
  }
  const borrar = () => { const c = ref.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); setVacio(true); onChange(null) }

  return (
    <div>
      <canvas ref={ref} aria-label="Recuadro de firma" className="w-full h-40 bg-superficie border-2 border-dashed border-borde-fuerte rounded-control touch-none cursor-crosshair"
        onPointerDown={inicio} onPointerMove={mover} onPointerUp={fin} onPointerLeave={fin} onPointerCancel={fin} />
      <div className="flex items-center justify-between mt-1">
        <span className="text-xs text-tinta-tenue">{vacio ? etiqueta : 'Firma capturada'}</span>
        <button type="button" onClick={borrar} className="text-xs font-bold text-tinta-suave hover:text-tinta">Borrar</button>
      </div>
    </div>
  )
}
