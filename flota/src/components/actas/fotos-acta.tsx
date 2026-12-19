'use client'
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react'
import { CHECK_ITEMS, FOTOS_RECORRIDO } from '@/lib/dominio/actaChecklist'
import { recortarFirma } from '@/lib/dominio/firma'
import { cn } from '@/lib/cn'

export type UrlDe = (clave: string) => string

// Todo lo grafico del acta, en orden: recorrido, novedades, fotos adicionales, fotos del cliente y las dos firmas.
// `url` convierte la clave guardada en una URL (con sesion o la publica del cliente). `firmas` trae las firmas ya
// recortadas (el PDF las prepara antes de capturar).
export function FotosActa({ acta, url, documento, firmas }: { acta: any; url: UrlDe; documento?: boolean; firmas?: { gestor?: string | null; cliente?: string | null } }) {
  const rec = FOTOS_RECORRIDO.filter((f) => acta.checklist?.fotos_recorrido?.[f.key]).map((f) => ({ label: f.label, clave: acta.checklist.fotos_recorrido[f.key] as string }))
  const enRec = new Set(rec.map((r) => r.clave))
  const novedades = CHECK_ITEMS.flatMap((item) => Object.entries<any>(acta.checklist?.[item]?.partes || {}).filter(([, p]) => p.foto)
    .map(([parte, p]) => ({ clave: p.foto as string, label: `${parte} — ${p.estado}${p.obs ? `: ${p.obs}` : ''}` })))
  const adicionales = (acta.fotos_urls || []).filter((c: string) => !enRec.has(c)).map((clave: string, i: number) => ({ clave, label: `Foto adicional ${i + 1}` }))
  const cliente = (acta.fotos_urls_cliente || []).map((clave: string, i: number) => ({ clave, label: `Foto del cliente ${i + 1}` }))
  const vacio = !rec.length && !novedades.length && !adicionales.length && !cliente.length && !acta.firma_url && !acta.firma_cliente_url
  return (
    <div className="flex flex-col gap-5">
      <Galeria titulo="Recorrido del vehículo" fotos={rec} url={url} documento={documento} />
      <Galeria titulo="Fotos de novedades" fotos={novedades} url={url} documento={documento} />
      <Galeria titulo="Fotos adicionales del gestor" fotos={adicionales} url={url} documento={documento} />
      <Galeria titulo="Fotos del cliente" fotos={cliente} url={url} documento={documento} />
      {(acta.firma_url || acta.firma_cliente_url) && (
        <div className="grid grid-cols-2 gap-3">
          {acta.firma_url && <Firma titulo="Firma del gestor de flota" src={firmas?.gestor ?? url(acta.firma_url)} recortar={!firmas} />}
          {acta.firma_cliente_url && <Firma titulo="Firma del cliente" src={firmas?.cliente ?? url(acta.firma_cliente_url)} recortar={!firmas} nombre={acta.nombre_cliente} />}
        </div>
      )}
      {vacio && <p className="text-sm text-tinta-tenue">Sin fotos ni firma en esta acta.</p>}
    </div>
  )
}

function Galeria({ titulo, fotos, url, documento }: { titulo: string; fotos: { clave: string; label: string }[]; url: UrlDe; documento?: boolean }) {
  if (!fotos.length) return null
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mb-2" data-corte>{titulo} ({fotos.length})</p>
      <div className={cn('grid grid-cols-2 gap-2', !documento && 'sm:grid-cols-3')}>
        {fotos.map((f, i) => (
          <a key={f.clave} href={url(f.clave)} target="_blank" rel="noreferrer" className="block group" data-corte={i >= 2 || undefined}>
            <img src={url(f.clave)} alt={f.label} loading={documento ? 'eager' : 'lazy'} className="w-full aspect-[4/3] object-cover rounded-lg border border-borde group-hover:opacity-90" />
            <p className="text-[11px] text-tinta-suave mt-1 leading-tight">{f.label}</p>
          </a>
        ))}
      </div>
    </div>
  )
}

function Firma({ titulo, src, nombre, recortar }: { titulo: string; src: string; nombre?: string | null; recortar?: boolean }) {
  const [final, setFinal] = useState(src)
  useEffect(() => { let ok = true; if (recortar) recortarFirma(src).then((u) => ok && setFinal(u)); else setFinal(src); return () => { ok = false } }, [src, recortar])
  return (
    <div data-corte>
      <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mb-2">{titulo}</p>
      <img src={final} alt={titulo} className="w-full h-32 object-contain p-2 border border-borde rounded-lg bg-white" />
      {nombre && <p className="text-xs text-tinta-suave mt-1">{nombre}</p>}
    </div>
  )
}
