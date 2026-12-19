'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, Copy, Download, FileSignature, Mail, MessageCircle, Plus, Send, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Boton, estiloBoton } from '@/components/ui/boton'
import { Area } from '@/components/ui/campo'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Aviso, Dato, Encabezado, Pildoras, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { usePdf } from '@/components/comun/pdf-oculto'
import { ChecklistVista } from '@/components/actas/checklist'
import { FotosActa } from '@/components/actas/fotos-acta'
import { DocumentoActa } from '@/components/actas/documento-acta'
import { FotoVehiculo } from '@/components/vehiculos/foto-vehiculo'
import { actasDeAsignacion, agruparActas, numActa, puedeEliminarActa, tipoActa, tipoActaFrase } from '@/lib/dominio/ciclosActas'
import { formatDate, formatKM } from '@/lib/dominio/format'
import { gmailShareUrl, waShareUrl } from '@/lib/dominio/shareLink'
import { recortarFirma } from '@/lib/dominio/firma'
import { urlArchivo } from '@/lib/urls'
import { cn } from '@/lib/cn'
import { eliminarActaAccion } from './acciones'

type Filtro = 'pendientes' | 'completas' | 'todas' | 'eliminadas'

export function ActasVista({ actas: todas, vehiculos, rol, verId, abrirEnviar }: { actas: any[]; vehiculos: any[]; rol: string; verId: string | null; abrirEnviar: boolean }) {
  const router = useRouter()
  const puedeEditar = rol !== 'lector'
  const esAdmin = rol === 'admin'
  const actas = useMemo(() => todas.filter((a) => !a.eliminada_en), [todas])
  const eliminadas = useMemo(() => todas.filter((a) => a.eliminada_en), [todas])
  const { ciclos, sueltas } = useMemo(() => agruparActas(actas), [actas])
  const [filtro, setFiltro] = useState<Filtro>('pendientes')
  const [viendoId, setViendoId] = useState<string | null>(verId)
  const [enviando, setEnviando] = useState<any>(abrirEnviar ? todas.find((a) => a.id === verId) ?? null : null)
  const [borrando, setBorrando] = useState<any>(null)
  const viendo = viendoId && !enviando ? todas.find((a) => a.id === viendoId) ?? null : null
  const cerrarVer = () => { setViendoId(null); if (verId) router.replace('/sustitutos/actas', { scroll: false }) }

  const porEntregar = vehiculos.filter((v) => v.estado === 'En proceso de entrega' && !actasDeAsignacion(v, actas).entrega)
  const pendientes = ciclos.filter((c) => !c.recibido)
  const completas = ciclos.filter((c) => c.recibido)
  const visibles = filtro === 'pendientes' ? pendientes : filtro === 'completas' ? completas : ciclos
  const elim = (a: any) => (esAdmin && puedeEliminarActa(a, actas) ? () => setBorrando(a) : undefined)

  return (
    <div className="max-w-4xl">
      <Encabezado titulo="Actas" descripcion="Entregado al cliente y recibido por Rentandes, con fotos y firmas."
        acciones={puedeEditar && <Link href="/sustitutos/actas/nueva" className={estiloBoton()}><Plus className="size-4" /> Nueva acta</Link>} />

      {porEntregar.length > 0 && (
        <section className="mb-6">
          <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mb-2">Actas de entrega por hacer ({porEntregar.length})</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {porEntregar.map((v) => (
              <div key={v.placa} className="flex items-center gap-3 p-3 rounded-tarjeta border-2 border-dashed border-amber-300 bg-amber-50/50">
                <FotoVehiculo v={v} soloRender className="w-20 h-12" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-tinta"><span className="font-mono">{v.placa}</span> · {v.cliente || 'Sin cliente'}</p>
                  <p className="text-xs text-tinta-suave truncate">{v.admin_flota ? `Solicitó ${v.admin_flota}` : v.modelo}{v.fecha_inicio ? ` · desde ${formatDate(v.fecha_inicio)}` : ''}</p>
                </div>
                {puedeEditar
                  ? <Link href={`/sustitutos/actas/nueva?placa=${v.placa}`} className={estiloBoton({ variante: 'aviso', tamano: 'sm' })}>Llenar <ArrowRight className="size-3.5" /></Link>
                  : <Etiqueta tono="aviso">Pendiente</Etiqueta>}
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mb-4">
        <Pildoras<Filtro> valor={filtro} onCambio={setFiltro} opciones={[
          { valor: 'pendientes', etiqueta: `Pendientes por recibir (${pendientes.length})` },
          { valor: 'completas', etiqueta: `Entregado y recibido (${completas.length})` },
          { valor: 'todas', etiqueta: `Todas (${ciclos.length})` },
          { valor: 'eliminadas', etiqueta: `Eliminadas (${eliminadas.length})` },
        ]} />
      </div>

      {filtro === 'eliminadas' ? (
        eliminadas.length === 0 ? <Vacio icono={Trash2} titulo="No hay actas eliminadas" /> : (
          <div className="flex flex-col gap-2">
            {eliminadas.map((a) => <Tarjeta key={a.id} className="opacity-70 bg-fondo"><FilaActa a={a} onVer={() => setViendoId(a.id)} conPlaca /></Tarjeta>)}
          </div>
        )
      ) : visibles.length === 0 ? (
        <Vacio icono={FileSignature} titulo="No hay actas en este grupo" />
      ) : (
        <div className="flex flex-col gap-3">
          {visibles.map(({ entrega, recibido }) => (
            <Tarjeta key={entrega.id} className={cn('overflow-hidden', recibido ? 'border-menta-200' : 'border-amber-200')}>
              <div className={cn('flex items-center justify-between px-4 py-2 text-xs font-bold', recibido ? 'bg-menta-50 text-menta-800' : 'bg-amber-50 text-amber-800')}>
                <span className="font-mono text-sm">{entrega.placa}</span>
                <span>{recibido ? '✓ Entregado y recibido' : 'Pendiente: recibido por Rentandes'}</span>
              </div>
              <FilaActa a={entrega} onVer={() => setViendoId(entrega.id)} onEnviar={puedeEditar ? () => setEnviando(entrega) : undefined} onEliminar={elim(entrega)} />
              {recibido ? (
                <div className="border-t border-borde"><FilaActa a={recibido} onVer={() => setViendoId(recibido.id)} onEnviar={puedeEditar ? () => setEnviando(recibido) : undefined} onEliminar={elim(recibido)} /></div>
              ) : puedeEditar && (
                <div className="border-t border-borde px-4 py-3 flex justify-end">
                  <Link href={`/sustitutos/actas/nueva?placa=${entrega.placa}&tipo=Recibido`} className={estiloBoton({ variante: 'secundario', tamano: 'sm' })}><Plus className="size-3.5" /> Crear acta recibido por Rentandes</Link>
                </div>
              )}
            </Tarjeta>
          ))}
          {filtro === 'todas' && sueltas.length > 0 && <>
            <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mt-4">Recibidos sin entrega en la app ({sueltas.length})</p>
            {sueltas.map((r) => <Tarjeta key={r.id}><FilaActa a={r} onVer={() => setViendoId(r.id)} onEnviar={puedeEditar ? () => setEnviando(r) : undefined} onEliminar={elim(r)} conPlaca /></Tarjeta>)}
          </>}
        </div>
      )}

      {viendo && <DetalleActa a={viendo} todas={todas} vehiculos={vehiculos} onCerrar={cerrarVer}
        onEnviar={puedeEditar && !viendo.bloqueada && !viendo.eliminada_en ? () => setEnviando(viendo) : undefined}
        onEliminar={esAdmin && puedeEliminarActa(viendo, actas) ? () => setBorrando(viendo) : undefined} />}
      <Modal abierto={!!enviando} onCerrar={() => { setEnviando(null); if (verId) router.replace('/sustitutos/actas', { scroll: false }) }}
        titulo={`Enviar para firma · ${enviando ? `${numActa(enviando)} · ${enviando.placa}` : ''}`}>
        {enviando && <EnviarFirma a={enviando} />}
      </Modal>
      <EliminarActa a={borrando} onCerrar={() => setBorrando(null)} onListo={() => { setBorrando(null); setViendoId(null) }} />
    </div>
  )
}

function FilaActa({ a, onVer, onEnviar, onEliminar, conPlaca }: { a: any; onVer: () => void; onEnviar?: () => void; onEliminar?: () => void; conPlaca?: boolean }) {
  return (
    <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
      <button onClick={onVer} className="text-left flex-1 min-w-0 group">
        <p className="text-sm font-bold text-tinta group-hover:text-menta-700">
          <span className="font-mono">{numActa(a)}</span> · {tipoActa(a)}{conPlaca && <> · <span className="font-mono">{a.placa}</span></>} · {a.cliente}
        </p>
        <p className="text-xs text-tinta-suave">{formatDate(a.fecha)} · {a.conductor || 'sin conductor'} · {a.fotos_urls?.length || 0} foto(s)</p>
        {a.eliminada_en && <p className="text-xs text-tinta-suave mt-0.5">Eliminada el {formatDate(a.eliminada_en.slice(0, 10))} · {a.motivo_eliminacion}{a.eliminada_por_email ? ` · ${a.eliminada_por_email}` : ''}</p>}
      </button>
      <div className="flex gap-2 shrink-0">
        {a.eliminada_en ? null : a.bloqueada ? (
          <Etiqueta tono="exito" className="h-8 px-3"><Check className="size-3.5" /> Firmada por el cliente</Etiqueta>
        ) : onEnviar ? (
          <Boton variante="aviso" tamano="sm" onClick={onEnviar}><Send className="size-3.5" /> Enviar para firma</Boton>
        ) : <Etiqueta tono="aviso" className="h-8 px-3">Pendiente de firma</Etiqueta>}
        {onEliminar && <Boton variante="peligroSuave" tamano="sm" onClick={onEliminar} aria-label="Eliminar acta"><Trash2 className="size-3.5" /></Boton>}
      </div>
    </div>
  )
}

function DetalleActa({ a, todas, vehiculos, onCerrar, onEnviar, onEliminar }: { a: any; todas: any[]; vehiculos: any[]; onCerrar: () => void; onEnviar?: () => void; onEliminar?: () => void }) {
  const { generando, generar, oculto } = usePdf()
  const [firmas, setFirmas] = useState<{ gestor?: string | null; cliente?: string | null } | null>(null)
  const entrega = a.acta_entrega_id ? todas.find((x) => x.id === a.acta_entrega_id) : null
  const vehiculo = vehiculos.find((v) => v.placa === a.placa)
  const pdf = async () => {
    // Las firmas se recortan antes de dibujar el documento, para que el PDF las capture ya listas.
    setFirmas({ gestor: a.firma_url ? await recortarFirma(urlArchivo(a.firma_url)) : null, cliente: a.firma_cliente_url ? await recortarFirma(urlArchivo(a.firma_cliente_url)) : null })
    await generar(`Acta_${a.tipo === 'Entrega' ? 'Entregado_al_cliente' : 'Recibido_por_Rentandes'}_${a.placa}_${String(a.consecutivo).padStart(4, '0')}.pdf`)
  }
  return (
    <Modal abierto onCerrar={onCerrar} ancho="lg" titulo={`${numActa(a)} · ${a.placa} · ${tipoActa(a)}`} descripcion={formatDate(a.fecha)}
      pie={<>
        {onEliminar && <Boton variante="peligroSuave" className="mr-auto" onClick={onEliminar}><Trash2 className="size-4" /> Eliminar</Boton>}
        {onEnviar && <Boton variante="aviso" onClick={onEnviar}><Send className="size-4" /> Enviar para firma</Boton>}
        <Boton variante="secundario" onClick={pdf} cargando={generando}>{!generando && <Download className="size-4" />} PDF</Boton>
      </>}>
      {a.eliminada_en && <Aviso tono="peligro" className="mb-3"><b>Acta eliminada</b> el {formatDate(a.eliminada_en.slice(0, 10))}{a.eliminada_por_email ? ` por ${a.eliminada_por_email}` : ''}. Motivo: {a.motivo_eliminacion}</Aviso>}
      <Etiqueta tono={a.bloqueada ? 'exito' : 'aviso'}>{a.bloqueada ? `Firmada por el cliente${a.firmada_en ? ` el ${formatDate(a.firmada_en.slice(0, 10))}` : ''}` : 'Pendiente de firma del cliente'}</Etiqueta>
      <div className="mt-3">
        <Dato etiqueta="Cliente">{a.cliente}</Dato>
        <Dato etiqueta="Conductor">{a.conductor || '—'}</Dato>
        <Dato etiqueta="Kilometraje">{a.kilometraje ? formatKM(a.kilometraje) : '—'}</Dato>
        <Dato etiqueta="Combustible">{a.nivel_combustible || '—'}</Dato>
        {entrega && <Dato etiqueta="Cierra la entrega">{numActa(entrega)} del {formatDate(entrega.fecha)}</Dato>}
      </div>
      <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mt-5 mb-2">Checklist</p>
      <ChecklistVista checklist={a.checklist} />
      {a.observaciones && <p className="text-sm text-tinta-suave mt-4"><b className="text-tinta">Observaciones del gestor:</b> {a.observaciones}</p>}
      {a.bloqueada && <p className="text-sm text-tinta-suave mt-2"><b className="text-tinta">Cliente:</b> {a.nombre_cliente}{a.observaciones_cliente ? ` — ${a.observaciones_cliente}` : ''}</p>}
      <div className="mt-5 pt-5 border-t border-borde"><FotosActa acta={a} url={urlArchivo} /></div>
      {firmas && oculto(<DocumentoActa acta={a} vehiculo={vehiculo} entrega={entrega} url={urlArchivo} firmas={firmas} />)}
    </Modal>
  )
}

// Enlace para que el cliente firme sin iniciar sesion.
function EnviarFirma({ a }: { a: any }) {
  const url = `${typeof window === "undefined" ? "" : window.location.origin}/acta-publica/${a.id}`
  const texto = `Acta ${tipoActaFrase(a)} de ${a.placa}, por favor revisa y firma:`
  const copiar = async () => {
    try { await navigator.clipboard.writeText(url); toast.success('Enlace copiado.') } catch { toast.error('No se pudo copiar: ' + url) }
  }
  return (
    <div>
      <p className="text-sm text-tinta-suave mb-4">El cliente abre el enlace sin iniciar sesión, ve el acta con sus fotos (sin poder editarla) y agrega su nombre, observaciones, fotos si quiere y su firma.</p>
      <div className="flex items-center gap-2 p-2 pl-3 rounded-control bg-fondo border border-borde mb-3">
        <span className="flex-1 text-xs font-mono text-tinta-suave truncate">{url}</span>
        <Boton variante="secundario" tamano="sm" onClick={copiar}><Copy className="size-3.5" /> Copiar</Boton>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <a href={waShareUrl(url, texto)} target="_blank" rel="noreferrer" className={estiloBoton({ variante: 'secundario' })}><MessageCircle className="size-4 text-green-600" /> WhatsApp</a>
        <a href={gmailShareUrl(url, `Acta ${a.placa}`, texto)} target="_blank" rel="noreferrer" className={estiloBoton({ variante: 'secundario' })}><Mail className="size-4 text-red-600" /> Gmail</a>
      </div>
    </div>
  )
}

function EliminarActa({ a, onCerrar, onListo }: { a: any; onCerrar: () => void; onListo: () => void }) {
  const [motivo, setMotivo] = useState('')
  const { pendiente, correr } = useAccion()
  const eliminar = async () => {
    if (!motivo.trim()) { toast.error('Escribe el motivo de la eliminación.'); return }
    const r = await correr(() => eliminarActaAccion(a.id, motivo), `${numActa(a)} eliminada. Queda en el filtro Eliminadas.`)
    if (r !== null) { setMotivo(''); onListo() }
  }
  return (
    <Modal abierto={!!a} onCerrar={onCerrar} bloquear={pendiente} titulo={a ? `Eliminar ${numActa(a)} · ${a.placa}` : ''}
      pie={<><Boton variante="secundario" onClick={onCerrar} disabled={pendiente}>Cancelar</Boton><Boton variante="peligro" onClick={eliminar} cargando={pendiente}>Eliminar acta</Boton></>}>
      {a && <p className="text-sm text-tinta-suave mb-3">El acta {tipoActaFrase(a)} {numActa(a)} sale de la lista y su enlace de firma deja de funcionar. No se borra: queda en <b>Eliminadas</b> con la fecha, tu correo y el motivo.</p>}
      <Area value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3} placeholder="Ej.: se creó con la placa equivocada" aria-label="Motivo" />
    </Modal>
  )
}
