'use client'
import { useState, useTransition } from 'react'
import { Check, CheckCircle2, PenLine } from 'lucide-react'
import { toast } from 'sonner'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada } from '@/components/ui/campo'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Dato } from '@/components/ui/varios'
import { ChecklistVista } from '@/components/actas/checklist'
import { FotosActa } from '@/components/actas/fotos-acta'
import { PhotoPicker } from '@/components/actas/foto-picker'
import { FirmaPad } from '@/components/actas/firma-pad'
import { formatDate, formatKM } from '@/lib/dominio/format'
import { numActa, tipoActaFrase } from '@/lib/dominio/ciclosActas'
import { TERMINOS, TERMINOS_ENCABEZADO, TERMINOS_TITULO } from '@/lib/dominio/terminos'
import { urlArchivoPublico } from '@/lib/urls'
import { cn } from '@/lib/cn'
import { firmarActaPublicaAccion } from './acciones'

// Lo que ve el cliente al abrir el enlace: el acta sin poder editarla y, abajo, su nombre, observaciones, fotos
// opcionales, aceptacion de terminos y firma.
export function ActaPublicaVista({ acta }: { acta: any }) {
  const [nombre, setNombre] = useState('')
  const [obs, setObs] = useState('')
  const [fotos, setFotos] = useState<File[]>([])
  const [firma, setFirma] = useState<File | null>(null)
  const [acepta, setAcepta] = useState(false)
  const [verTerminos, setVerTerminos] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [lista, setLista] = useState(false)
  const [pendiente, iniciar] = useTransition()
  const url = (c: string) => urlArchivoPublico(acta.id, c)
  const firmada = acta.bloqueada || lista
  // Antes de firmar no se muestra la firma del cliente (no existe); despues, todo.
  const vista = firmada ? acta : { ...acta, firma_cliente_url: null, fotos_urls_cliente: [] }

  const pedir = () => {
    if (!nombre.trim()) { toast.error('Escribe tu nombre.'); return }
    if (!firma) { toast.error('Falta tu firma.'); return }
    if (TERMINOS.length && !acepta) { toast.error(`Debes aceptar los ${TERMINOS_TITULO.toLowerCase()} para firmar.`); return }
    setConfirmando(true)
  }
  const enviar = () => iniciar(async () => {
    const fd = new FormData()
    fd.set('nombre_cliente', nombre.trim()); fd.set('observaciones_cliente', obs)
    fotos.forEach((f) => fd.append('foto', f)); fd.set('firma', firma!)
    try {
      const r = await firmarActaPublicaAccion(acta.id, fd)
      if (!r.ok) { toast.error(r.error); return }
      setLista(true); setConfirmando(false); window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      toast.error('No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.')
    }
  })

  return (
    <div className="min-h-dvh bg-fondo">
      <header className="bg-petroleo-800 text-white">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rentandes-logo-blanco.png" alt="rentandes" className="h-6" />
          <span className="text-xs text-petroleo-100">Acta de vehículo sustituto</span>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-4">
        {lista && (
          <div className="rounded-tarjeta bg-menta-50 border border-menta-200 p-5 flex gap-3 aparecer">
            <CheckCircle2 className="size-6 text-menta-700 shrink-0" />
            <div><p className="font-bold text-menta-800">¡Listo, {nombre.split(' ')[0]}! El acta quedó firmada.</p><p className="text-sm text-menta-800">No necesitas hacer nada más. Puedes cerrar esta página.</p></div>
          </div>
        )}
        <Tarjeta className="p-5">
          <p className="text-xs font-semibold text-menta-700">{numActa(acta)} · {formatDate(acta.fecha)}</p>
          <h1 className="text-xl font-extrabold text-petroleo-800 mt-1">Acta {tipoActaFrase(acta)}</h1>
          <p className="font-mono text-2xl font-bold tracking-wider text-tinta mt-1">{acta.placa}</p>
          <div className="mt-4">
            <Dato etiqueta="Cliente">{acta.cliente || '—'}</Dato>
            <Dato etiqueta="Conductor">{acta.conductor || '—'}</Dato>
            <Dato etiqueta="Kilometraje">{acta.kilometraje ? formatKM(acta.kilometraje) : '—'}</Dato>
            <Dato etiqueta="Combustible">{acta.nivel_combustible || '—'}</Dato>
          </div>
        </Tarjeta>
        <Tarjeta className="p-5">
          <p className="text-sm font-bold text-tinta mb-3">Estado del vehículo</p>
          <ChecklistVista checklist={acta.checklist} />
          {acta.observaciones && <p className="text-sm text-tinta-suave mt-4"><b className="text-tinta">Observaciones del gestor:</b> {acta.observaciones}</p>}
        </Tarjeta>
        <Tarjeta className="p-5"><FotosActa acta={vista} url={url} /></Tarjeta>

        {!firmada && (
          <Tarjeta className="p-5">
            <p className="text-base font-bold text-petroleo-800 flex items-center gap-2 mb-4"><PenLine className="size-5 text-menta-600" /> Tu confirmación</p>
            <div className="flex flex-col gap-4">
              <Campo etiqueta="Tu nombre completo" htmlFor="p-nombre" obligatorio><Entrada id="p-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" /></Campo>
              <Campo etiqueta="Observaciones (opcional)" htmlFor="p-obs"><Area id="p-obs" value={obs} onChange={(e) => setObs(e.target.value)} rows={2} placeholder="Ej.: rayón en la puerta trasera" /></Campo>
              <div><p className="text-xs font-semibold text-tinta-suave mb-1.5">Fotos tuyas (opcional)</p><PhotoPicker fotos={fotos} onChange={setFotos} onError={(m) => toast.error(m)} /></div>
              <div><p className="text-xs font-semibold text-tinta-suave mb-1.5">Tu firma <span className="text-red-600">*</span></p><FirmaPad onChange={setFirma} /></div>
              {TERMINOS.length > 0 && (
                <div className="rounded-control border border-borde">
                  <div className="flex items-start gap-3 p-3">
                    <button type="button" role="checkbox" aria-checked={acepta} aria-label="Acepto los términos" onClick={() => setAcepta((a) => !a)}
                      className={cn('mt-0.5 size-5 shrink-0 rounded border-2 grid place-items-center text-white', acepta ? 'bg-menta-600 border-menta-600' : 'bg-superficie border-borde-fuerte')}>
                      {acepta && <Check className="size-3.5" strokeWidth={3} />}
                    </button>
                    <p className="text-sm text-tinta">Acepto los <button type="button" onClick={() => setVerTerminos((v) => !v)} className="font-bold text-menta-700 underline">{TERMINOS_TITULO.toLowerCase()}</button></p>
                  </div>
                  {verTerminos && (
                    <div className="border-t border-borde bg-fondo px-3 py-3 max-h-72 overflow-y-auto text-xs text-tinta-suave leading-relaxed flex flex-col gap-2">
                      <p className="font-bold text-tinta text-sm">{TERMINOS_TITULO}</p>
                      {TERMINOS_ENCABEZADO && <p className="font-semibold text-tinta">{TERMINOS_ENCABEZADO}</p>}
                      {TERMINOS.map((t, i) => <p key={i}>{t}</p>)}
                    </div>
                  )}
                </div>
              )}
              <Boton tamano="lg" className="w-full" onClick={pedir} disabled={TERMINOS.length > 0 && !acepta}>Firmar y enviar</Boton>
            </div>
          </Tarjeta>
        )}
        {acta.bloqueada && !lista && (
          <p className="text-center text-sm text-menta-800 font-semibold py-2">Esta acta ya fue firmada{acta.nombre_cliente ? ` por ${acta.nombre_cliente}` : ''}. No se necesitan más acciones.</p>
        )}
      </main>
      <Modal abierto={confirmando} onCerrar={() => !pendiente && setConfirmando(false)} titulo="Confirmar envío" bloquear={pendiente}
        pie={<><Boton variante="secundario" onClick={() => setConfirmando(false)} disabled={pendiente}>Cancelar</Boton><Boton onClick={enviar} cargando={pendiente}>Sí, firmar y enviar</Boton></>}>
        <p className="text-sm text-tinta-suave">Vas a firmar el acta {tipoActaFrase(acta)} de <b className="text-tinta">{acta.placa}</b> con tu nombre{fotos.length ? ', tus fotos' : ''} y tu firma. Después de enviarla queda cerrada y no se puede editar.</p>
      </Modal>
    </div>
  )
}
