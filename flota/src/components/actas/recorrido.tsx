'use client'
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from 'react'
import { Camera, Check, ChevronDown } from 'lucide-react'
import { FOTOS_RECORRIDO, siguienteRecorrido } from '@/lib/dominio/actaChecklist'
import { cn } from '@/lib/cn'
import { CameraModal, PhotoPicker } from './foto-picker'

type Fotos = Record<string, File | undefined>

// Fotos obligatorias del acta (4 diagonales, habitaculo y tablero). "Iniciar recorrido" abre la camara y las pide
// una por una en el orden de la vuelta al carro; cada una tambien se puede repetir o subir desde su casilla.
export function FotoRecorrido({ fotos, setFotos, onError }: { fotos: Fotos; setFotos: (f: (m: Fotos) => Fotos) => void; onError: (m: string) => void }) {
  const [camara, setCamara] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const siguiente = siguienteRecorrido(fotos)
  const tomadas = FOTOS_RECORRIDO.filter((f) => fotos[f.key]).length
  const total = FOTOS_RECORRIDO.length
  const urls = useMemo(() => Object.fromEntries(Object.entries(fotos).filter(([, f]) => f).map(([k, f]) => [k, URL.createObjectURL(f!)])), [fotos])
  useEffect(() => () => Object.values(urls).forEach((u) => URL.revokeObjectURL(u)), [urls])

  const iniciar = () => {
    if (typeof navigator.mediaDevices?.getUserMedia === 'function') setCamara(true)
    else onError('Este navegador no permite abrir la cámara aquí: usa "Tomar foto" o "Subir archivo" en cada casilla.')
  }
  const capturar = (f: File) => setFotos((m) => { const k = siguienteRecorrido(m)?.key; return k ? { ...m, [k]: f } : m })

  return (
    <div className="rounded-tarjeta border border-borde overflow-hidden">
      <div className="bg-fondo px-4 py-3">
        <p className="text-sm text-tinta"><b>4 diagonales</b>, <b>habitáculo</b> y <b>tablero con motor encendido</b>, empezando por la esquina delantera izquierda.</p>
        {siguiente ? (
          <button type="button" onClick={iniciar} className="mt-3 w-full flex items-center justify-center gap-2 h-11 rounded-control bg-menta-600 hover:bg-menta-700 text-white text-sm font-bold">
            <Camera className="size-4" /> {tomadas ? `Continuar recorrido (${tomadas} de ${total})` : 'Iniciar recorrido de fotos'}
          </button>
        ) : <p className="mt-2 text-sm font-bold text-menta-700">✓ Recorrido completo ({total} de {total})</p>}
      </div>
      <div className="border-t border-borde px-4 py-3">
        <div className="grid grid-cols-6 gap-2">
          {FOTOS_RECORRIDO.map((f, i) => (
            <button key={f.key} type="button" onClick={() => setAbierto(true)} title={f.label} aria-label={f.label}
              className={cn('relative aspect-square rounded-lg overflow-hidden border-2', urls[f.key] ? 'border-menta-500' : 'border-dashed border-borde-fuerte bg-superficie')}>
              {urls[f.key] ? <img src={urls[f.key]} alt="" className="size-full object-cover" /> : <span className="absolute inset-0 grid place-items-center text-tinta-tenue text-sm font-bold">{i + 1}</span>}
              {urls[f.key] && <span className="absolute top-0.5 right-0.5 bg-menta-500 text-white rounded-full size-4 grid place-items-center"><Check className="size-3" strokeWidth={3} /></span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setAbierto((a) => !a)} className="mt-2 w-full flex items-center justify-center gap-1 text-xs font-bold text-tinta-suave hover:text-tinta">
          {abierto ? 'Ocultar casillas' : 'Subir o repetir una por una'} <ChevronDown className={cn('size-3.5 transition-transform', abierto && 'rotate-180')} />
        </button>
      </div>
      {abierto && (
        <div className="border-t border-borde px-4 divide-y divide-borde">
          {FOTOS_RECORRIDO.map((f, i) => (
            <div key={f.key} className="py-3">
              <p className={cn('text-xs font-bold mb-2', fotos[f.key] ? 'text-menta-700' : 'text-tinta')}>{fotos[f.key] ? '✓' : `${i + 1}.`} {f.label}</p>
              <PhotoPicker single fotos={fotos[f.key] ? [fotos[f.key]!] : []} onError={onError}
                guia={{ titulo: f.label, ayuda: f.ayuda, silueta: f.silueta, paso: i + 1, total }}
                onChange={(fs) => setFotos((m) => ({ ...m, [f.key]: fs[0] }))} />
            </div>
          ))}
        </div>
      )}
      {camara && siguiente && (
        <CameraModal
          guia={{ titulo: siguiente.label, ayuda: siguiente.ayuda, silueta: siguiente.silueta, paso: FOTOS_RECORRIDO.indexOf(siguiente) + 1, total }}
          miniaturas={FOTOS_RECORRIDO.map((f) => ({ key: f.key, label: f.label, url: urls[f.key] }))}
          onRepetir={(k) => setFotos((m) => ({ ...m, [k]: undefined }))}
          onCapture={capturar} onClose={() => setCamara(false)} onFail={(msg) => { setCamara(false); onError(msg) }} />
      )}
    </div>
  )
}
