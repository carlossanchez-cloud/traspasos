'use client'
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Camera, Upload, X, Zap } from 'lucide-react'
import { isValidImage } from '@/lib/dominio/actaChecklist'
import { IMAGEN, precargarSiluetas } from '@/lib/dominio/siluetas'
import { cn } from '@/lib/cn'

function Silueta({ tipo }: { tipo: string }) {
  const [src, espejo] = IMAGEN[tipo] || []
  if (!src) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" aria-hidden="true" className="max-w-full max-h-full object-contain"
    style={{ opacity: 0.95, filter: 'drop-shadow(0 0 2px rgba(0,0,0,.9))', transform: espejo ? 'scaleX(-1)' : undefined }} />
}

// Selector de fotos con dos caminos: "Subir archivos" (galeria / disco) y "Tomar foto" (camara en vivo
// via getUserMedia, en celular y en computador; el navegador pide el permiso). Si la camara no esta
// disponible o se niega el permiso, cae al input con capture, que en celular abre la app de camara.
// Las fotos se acumulan: cada subida o captura se suma a las anteriores, y cada una se puede quitar.
// Con `single` maneja una sola foto (la de una novedad puntual): reemplaza en vez de sumar y la camara
// se cierra sola al disparar. `guia` (opcional) se pasa tal cual a la camara.
export function PhotoPicker({ fotos, onChange, onError, single, guia }: { fotos: File[]; onChange: (f: File[]) => void; onError: (m: string) => void; single?: boolean; guia?: any }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const captureRef = useRef<HTMLInputElement>(null)
  const [camera, setCamera] = useState(false)

  const add = (files: File[]) => {
    const valid = files.filter(isValidImage)
    if (valid.length < files.length) onError('Algunas fotos no son imágenes válidas o pesan más de 8MB — se omitieron.')
    if (valid.length) onChange(single ? [valid[0]] : [...fotos, ...valid])
  }
  const fromInput = (e: React.ChangeEvent<HTMLInputElement>) => { add([...(e.target.files ?? [])]); e.target.value = '' }

  const openCamera = () => {
    if (typeof navigator.mediaDevices?.getUserMedia === "function") setCamera(true)
    else captureRef.current?.click()
  }

  const previews = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos])
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews])

  const btn = cn('flex-1 flex items-center justify-center gap-2 font-semibold rounded-control border border-borde-fuerte bg-superficie text-tinta hover:bg-fondo', single ? 'text-xs h-9 px-2' : 'text-sm h-10 px-3')
  return (
    <div>
      <div className="flex gap-2">
        <button type="button" onClick={() => fileRef.current?.click()} className={btn}>
          <Upload className="size-4" /> {single ? 'Subir archivo' : 'Subir archivos'}
        </button>
        <button type="button" onClick={openCamera} className={btn}>
          <Camera className="size-4" /> {fotos.length && single ? 'Repetir foto' : 'Tomar foto'}
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" multiple={!single} onChange={fromInput} className="hidden" />
      <input ref={captureRef} type="file" accept="image/*" capture="environment" onChange={fromInput} className="hidden" />

      {fotos.length > 0 && (
        <div className={single ? 'w-28 mt-2' : 'grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3'}>
          {previews.map((url, i) => (
            <div key={url} className="relative aspect-square rounded-lg overflow-hidden border border-borde bg-fondo">
              <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
              <button type="button" onClick={() => onChange(fotos.filter((_, j) => j !== i))} aria-label="Quitar foto"
                className="absolute top-1 right-1 bg-slate-900/70 hover:bg-slate-900 text-white rounded-full p-1">
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      {!single && <p className="text-xs text-tinta-tenue mt-2">{fotos.length} foto(s) seleccionada(s)</p>}

      {camera && (
        <CameraModal
          guia={guia}
          onCapture={(file) => { add([file]); if (single) setCamera(false) }}
          onClose={() => setCamera(false)}
          onFail={(msg) => { setCamera(false); onError(msg); captureRef.current?.click() }}
        />
      )}
    </div>
  )
}

// Con `guia` ({ titulo, ayuda, paso, total, silueta }) muestra encima de la camara que foto toca tomar y una
// silueta de referencia. A la derecha van las miniaturas de lo capturado, para ver al momento que cada foto
// quedo guardada y enfocada (tocar una la agranda). `miniaturas` ([{ key, label, url }], url vacia = pendiente)
// la pasa el recorrido guiado; sin ella se muestran las fotos tomadas en esta apertura de la camara.
// `onRepetir(key)` permite descartar una del recorrido desde la vista ampliada para tomarla de nuevo.
export function CameraModal({ onCapture, onClose, onFail, guia, miniaturas, onRepetir }: { onCapture: (f: File) => void; onClose: () => void; onFail: (m: string) => void; guia?: any; miniaturas?: { key: string; label: string; url?: string }[]; onRepetir?: (k: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [stream, setStream] = useState<any>(null)
  // Flash: la web no tiene flash de disparo, pero en los celulares que lo permiten (Chrome en Android) se
  // puede prender la luz de la camara como linterna mientras se toman las fotos.
  const [flashDisponible, setFlashDisponible] = useState(false)
  const [flashOn, setFlashOn] = useState(false)
  const [enfoqueDisponible, setEnfoqueDisponible] = useState(false)
  const [enfoque, setEnfoque] = useState<any>(null) // { x, y } en px dentro del contenedor, para el anillo
  const [sesion, setSesion] = useState<string[]>([]) // object URLs de lo tomado en esta apertura (modo libre)
  const [flash, setFlash] = useState(false)
  const [viendo, setViendo] = useState<any>(null)
  // onFail llega como funcion nueva en cada render del padre (que se re-renderiza con cada foto);
  // por ref para no reabrir la camara cada vez.
  const onFailRef = useRef(onFail)
  useEffect(() => { onFailRef.current = onFail })

  useEffect(() => { if (guia?.silueta) precargarSiluetas() }, [guia?.silueta])

  useEffect(() => {
    let s: MediaStream | null = null
    let cancelled = false
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } }, audio: false })
      .then((st: MediaStream) => {
        if (cancelled) { st.getTracks().forEach((t) => t.stop()); return }
        s = st
        setStream(st)
        videoRef.current!.srcObject = st
        const caps = st.getVideoTracks()[0]?.getCapabilities?.() || {} as any
        setFlashDisponible(Boolean((caps as any).torch))
        setEnfoqueDisponible(Boolean((caps as any).focusMode?.includes('single-shot') || (caps as any).focusMode?.includes('manual')))
      })
      .catch((err: any) => onFailRef.current(err.name === 'NotAllowedError'
        ? 'No diste permiso para usar la cámara. Puedes activarlo en la configuración del navegador.'
        : 'No se pudo abrir la cámara de este dispositivo.'))
    return () => { cancelled = true; s?.getTracks().forEach((t) => t.stop()) }
  }, [])
  useEffect(() => () => sesion.forEach((u) => URL.revokeObjectURL(u)), [sesion])

  // Tocar para enfocar: se le pasa a la camara el punto tocado (0..1 sobre la imagen real, descontando las
  // franjas negras de object-contain) y se pide un enfoque puntual. Solo en navegadores que lo soportan
  // (Chrome en Android); en el resto la camara sigue con su autoenfoque y el toque no hace nada.
  const enfocar = async (e: React.MouseEvent) => {
    if (!enfoqueDisponible || !stream) return
    const v = videoRef.current!
    const r = v.getBoundingClientRect()
    const escala = Math.min(r.width / v.videoWidth, r.height / v.videoHeight)
    const w = v.videoWidth * escala
    const h = v.videoHeight * escala
    const x = (e.clientX - r.left - (r.width - w) / 2) / w
    const y = (e.clientY - r.top - (r.height - h) / 2) / h
    if (x < 0 || x > 1 || y < 0 || y > 1) return
    setEnfoque({ x: e.clientX - r.left, y: e.clientY - r.top, t: Date.now() })
    const track = stream.getVideoTracks()[0]
    const modos: string[] = (track.getCapabilities() as any).focusMode || []
    try {
      await track.applyConstraints({ advanced: [{ pointsOfInterest: [{ x, y }], focusMode: modos.includes('single-shot') ? 'single-shot' : 'manual' }] } as any)
      // Despues de unos segundos vuelve al autoenfoque continuo, para la siguiente foto.
      if (modos.includes('continuous')) setTimeout(() => track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] } as any).catch(() => {}), 4000)
    } catch {
      setEnfoqueDisponible(false)
    }
  }
  useEffect(() => {
    if (!enfoque) return
    const id = setTimeout(() => setEnfoque(null), 900)
    return () => clearTimeout(id)
  }, [enfoque])

  const toggleFlash = async () => {
    try {
      await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: !flashOn }] } as any)
      setFlashOn(!flashOn)
    } catch {
      setFlashDisponible(false)
    }
  }

  const capturar = () => {
    const v = videoRef.current!
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d')!.drawImage(v, 0, 0)
    canvas.toBlob((blob) => {
      if (!blob) return
      onCapture(new File([blob], `camara-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      if (!miniaturas) setSesion((l) => [...l, URL.createObjectURL(blob)])
      setFlash(true)
      setTimeout(() => setFlash(false), 150)
    }, 'image/jpeg', 0.85)
  }

  const thumbs = miniaturas || sesion.map((url, i) => ({ key: url, label: `Foto ${i + 1}`, url } as { key: string; label: string; url?: string }))
  const tomadas = thumbs.filter((t) => t.url).length

  return (
    // En vertical: titulo arriba, video y miniaturas al medio, controles abajo. En horizontal (apaisado:)
    // los controles pasan a una columna a la derecha y el titulo flota sobre el video, para que la camara
    // ocupe casi toda la pantalla.
    <div className="fixed inset-0 z-[60] bg-black flex flex-col apaisado:flex-row">
      <div className="relative flex-1 flex flex-col min-h-0 min-w-0">
      {guia && (
        <div className="bg-slate-900 text-white px-4 py-2.5 apaisado:absolute apaisado:top-0 apaisado:left-0 apaisado:right-16 apaisado:z-10 apaisado:bg-black/55 apaisado:px-3 apaisado:py-1 apaisado:pointer-events-none">
          {guia.paso && <p className="text-xs font-bold text-emerald-300 apaisado:text-[10px] apaisado:inline apaisado:mr-2">Foto {guia.paso} de {guia.total}</p>}
          <p className="text-lg font-black leading-tight apaisado:text-sm apaisado:inline">{guia.titulo}</p>
          <p className="text-xs text-slate-300 mt-0.5 apaisado:hidden">{guia.ayuda}</p>
        </div>
      )}
      <div className="flex-1 flex min-h-0">
        <div className="relative flex-1 flex items-center justify-center overflow-hidden" onClick={enfocar}>
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-contain" />
          {enfoque && (
            <div key={enfoque.t} className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-2 border-yellow-300 pointer-events-none animate-ping"
              style={{ left: enfoque.x, top: enfoque.y, animationIterationCount: 1 }} />
          )}
          {guia?.silueta && (
            // Guia chica en la esquina superior izquierda (abajo en horizontal), solo la silueta sin recuadro,
            // para no tapar lo que se esta fotografiando.
            <div className="absolute top-2 left-2 w-32 sm:w-44 pointer-events-none apaisado:top-auto apaisado:bottom-2 apaisado:w-28">
              <div className="h-16 sm:h-24 flex items-center justify-center apaisado:h-12"><Silueta tipo={guia.silueta} /></div>
            </div>
          )}
          {!stream && <p className="absolute text-white text-sm px-6 text-center">Abriendo cámara… acepta el permiso si el navegador lo pide.</p>}
          {flash && <div className="absolute inset-0 bg-white/70" />}
        </div>
        {thumbs.length > 0 && (
          <div className="w-20 sm:w-28 shrink-0 bg-slate-950 overflow-y-auto p-1.5 flex flex-col gap-1.5 apaisado:w-14 apaisado:p-1 apaisado:gap-1">
            {thumbs.map((t, i) => (
              <button key={t.key} type="button" disabled={!t.url} onClick={() => setViendo(t)}
                className={`relative aspect-square rounded-md overflow-hidden border-2 shrink-0 ${t.url ? 'border-emerald-400' : 'border-dashed border-slate-600'}`}>
                {t.url
                  ? <img src={t.url} alt={t.label} className="w-full h-full object-cover" />
                  : <span className="absolute inset-0 flex items-center justify-center text-slate-500 text-sm font-bold">{i + 1}</span>}
                {t.url && <span className="absolute top-0.5 right-0.5 bg-emerald-500 text-white text-[10px] font-black rounded-full w-4 h-4 flex items-center justify-center">✓</span>}
                <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] leading-tight px-0.5 py-0.5 truncate">{t.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      </div>
      <div className="flex items-center justify-between gap-3 p-4 bg-black apaisado:flex-col-reverse apaisado:w-20 apaisado:px-2 apaisado:py-3">
        <div className="w-24 flex flex-col items-start gap-1 apaisado:w-auto apaisado:items-center">
          {flashDisponible && (
            <button type="button" onClick={toggleFlash} aria-pressed={flashOn}
              className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg border ${flashOn ? 'bg-yellow-400 text-slate-900 border-yellow-400' : 'text-white border-white/40'}`}>
              <Zap className="size-3.5" /> <span className="apaisado:hidden">Flash </span>{flashOn ? 'on' : 'off'}
            </button>
          )}
          <span className="text-white text-xs apaisado:text-[10px] apaisado:text-center">{tomadas} tomada(s)</span>
        </div>
        <button type="button" onClick={capturar} disabled={!stream} aria-label="Tomar foto"
          className="w-16 h-16 rounded-full bg-white border-4 border-slate-400 disabled:opacity-40 apaisado:w-14 apaisado:h-14 shrink-0" />
        <button type="button" onClick={onClose} className="w-24 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-2 rounded-lg apaisado:w-full apaisado:text-xs apaisado:px-1">
          Listo
        </button>
      </div>

      {viendo && (
        <div className="absolute inset-0 z-10 bg-black/95 flex flex-col">
          <p className="text-white font-bold px-4 py-3">{viendo.label}</p>
          <div className="flex-1 min-h-0 flex items-center justify-center p-2">
            <img src={viendo.url} alt={viendo.label} className="max-w-full max-h-full object-contain" />
          </div>
          <div className="flex gap-2 p-4">
            {onRepetir && (
              <button type="button" onClick={() => { onRepetir(viendo.key); setViendo(null) }}
                className="flex-1 text-sm font-bold text-white border border-white/40 px-3 py-2.5 rounded-lg">
                Repetir esta foto
              </button>
            )}
            <button type="button" onClick={() => setViendo(null)}
              className="flex-1 text-sm font-bold text-white bg-emerald-600 px-3 py-2.5 rounded-lg">
              Se ve bien, volver
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
