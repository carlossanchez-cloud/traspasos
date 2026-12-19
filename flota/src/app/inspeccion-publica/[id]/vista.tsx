'use client'
import { useState, useTransition } from 'react'
import { CheckCircle2, PenLine } from 'lucide-react'
import { toast } from 'sonner'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada } from '@/components/ui/campo'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { FirmaPad } from '@/components/actas/firma-pad'
import { DocumentoInspeccion } from '@/components/inspecciones/documento'
import { numInspeccion, tipoInspeccion } from '@/lib/dominio/inspecciones'
import { formatDate } from '@/lib/dominio/format'
import { urlArchivoInspeccion } from '@/lib/urls'
import { firmarInspeccionPublicaAccion } from './acciones'

export function InspeccionPublicaVista({ inspeccion: i }: { inspeccion: any }) {
  const [nombre, setNombre] = useState('')
  const [obs, setObs] = useState('')
  const [firma, setFirma] = useState<File | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [lista, setLista] = useState(false)
  const [pendiente, iniciar] = useTransition()
  const firmada = i.bloqueada || lista

  const pedir = () => {
    if (!nombre.trim()) { toast.error('Escribe tu nombre.'); return }
    if (!firma) { toast.error('Falta tu firma.'); return }
    setConfirmando(true)
  }
  const enviar = () => iniciar(async () => {
    const fd = new FormData()
    fd.set('nombre_cliente', nombre.trim()); fd.set('observaciones_cliente', obs); fd.set('firma', firma!)
    try {
      const r = await firmarInspeccionPublicaAccion(i.id, fd)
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
          <span className="text-xs text-petroleo-100">Inspección de activo</span>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-4">
        {lista && (
          <div className="rounded-tarjeta bg-menta-50 border border-menta-200 p-5 flex gap-3 aparecer">
            <CheckCircle2 className="size-6 text-menta-700 shrink-0" />
            <div><p className="font-bold text-menta-800">¡Listo, {nombre.split(' ')[0]}! La inspección quedó firmada.</p><p className="text-sm text-menta-800">No necesitas hacer nada más. Puedes cerrar esta página.</p></div>
          </div>
        )}
        <Tarjeta className="p-5">
          <p className="text-xs font-semibold text-menta-700">{numInspeccion(i)} · {formatDate(i.fecha)}</p>
          <h1 className="text-xl font-extrabold text-petroleo-800 mt-1 mb-4">{tipoInspeccion(i.tipo)}</h1>
          <DocumentoInspeccion i={i} url={(c) => urlArchivoInspeccion(i.id, c)} ocultarFirmaCliente={!i.bloqueada} />
        </Tarjeta>
        {!firmada && (
          <Tarjeta className="p-5">
            <p className="text-base font-bold text-petroleo-800 flex items-center gap-2 mb-4"><PenLine className="size-5 text-menta-600" /> Tu confirmación</p>
            <div className="flex flex-col gap-4">
              <Campo etiqueta="Tu nombre completo" htmlFor="p-nombre" obligatorio><Entrada id="p-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" /></Campo>
              <Campo etiqueta="Observaciones (opcional)" htmlFor="p-obs"><Area id="p-obs" value={obs} onChange={(e) => setObs(e.target.value)} rows={2} placeholder="Si ves algo distinto a lo registrado, escríbelo aquí" /></Campo>
              <div><p className="text-xs font-semibold text-tinta-suave mb-1.5">Tu firma <span className="text-red-600">*</span></p><FirmaPad onChange={setFirma} /></div>
              <Boton tamano="lg" className="w-full" onClick={pedir}>Firmar y enviar</Boton>
            </div>
          </Tarjeta>
        )}
        {i.bloqueada && !lista && <p className="text-center text-sm text-menta-800 font-semibold py-2">Esta inspección ya fue firmada{i.nombre_cliente ? ` por ${i.nombre_cliente}` : ''}. No se necesitan más acciones.</p>}
      </main>
      <Modal abierto={confirmando} onCerrar={() => !pendiente && setConfirmando(false)} titulo="Confirmar envío" bloquear={pendiente}
        pie={<><Boton variante="secundario" onClick={() => setConfirmando(false)} disabled={pendiente}>Cancelar</Boton><Boton onClick={enviar} cargando={pendiente}>Sí, firmar y enviar</Boton></>}>
        <p className="text-sm text-tinta-suave">Vas a firmar la inspección de <b className="text-tinta">{i.activo}</b> con tu nombre y tu firma. Después de enviarla queda cerrada y no se puede editar.</p>
      </Modal>
    </div>
  )
}
