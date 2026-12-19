'use client'
import { Copy, Mail, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Boton, estiloBoton } from '@/components/ui/boton'
import { gmailShareUrl, waShareUrl } from '@/lib/dominio/shareLink'

// Enlace para que el cliente firme sin iniciar sesión: copiar, WhatsApp o Gmail.
export function EnviarEnlace({ ruta, texto, asunto, explicacion }: { ruta: string; texto: string; asunto: string; explicacion: string }) {
  const url = `${typeof window === 'undefined' ? '' : window.location.origin}${ruta}`
  const copiar = async () => {
    try { await navigator.clipboard.writeText(url); toast.success('Enlace copiado.') } catch { toast.error('No se pudo copiar: ' + url) }
  }
  return (
    <div>
      <p className="text-sm text-tinta-suave mb-4">{explicacion}</p>
      <div className="flex items-center gap-2 p-2 pl-3 rounded-control bg-fondo border border-borde mb-3">
        <span className="flex-1 text-xs font-mono text-tinta-suave truncate">{url}</span>
        <Boton variante="secundario" tamano="sm" onClick={copiar}><Copy className="size-3.5" /> Copiar</Boton>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <a href={waShareUrl(url, texto)} target="_blank" rel="noreferrer" className={estiloBoton({ variante: 'secundario' })}><MessageCircle className="size-4 text-green-600" /> WhatsApp</a>
        <a href={gmailShareUrl(url, asunto, texto)} target="_blank" rel="noreferrer" className={estiloBoton({ variante: 'secundario' })}><Mail className="size-4 text-red-600" /> Gmail</a>
      </div>
    </div>
  )
}
