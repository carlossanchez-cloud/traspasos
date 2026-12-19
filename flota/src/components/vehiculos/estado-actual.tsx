'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Check, GitCompareArrows, Mail, MessageCircle, Pencil, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Boton, estiloBoton } from '@/components/ui/boton'
import { Modal } from '@/components/ui/modal'
import { Tarjeta, TituloTarjeta } from '@/components/ui/tarjeta'
import { Area, Campo } from '@/components/ui/campo'
import { Aviso, Vacio } from '@/components/ui/varios'
import { ChecklistEditor, ChecklistVista } from '@/components/actas/checklist'
import { PhotoPicker } from '@/components/actas/foto-picker'
import { useAccion } from '@/components/comun/usar-accion'
import { guardarEstadoActualAccion } from '@/app/(app)/sustitutos/actas/acciones'
import { ESTADO_COLOR } from '@/lib/dominio/actaChecklist'
import { novedadesActa } from '@/lib/dominio/recepcion'
import { actaMasReciente, checklistDesde, diferenciasChecklist, fotosDeActa, textoEstadoActual } from '@/lib/dominio/estadoActual'
import { numActa, tipoActa, tipoActaFrase } from '@/lib/dominio/ciclosActas'
import { formatDate } from '@/lib/dominio/format'
import { gmailTextUrl, waTextUrl } from '@/lib/dominio/shareLink'
import { urlArchivo } from '@/lib/urls'
import { cn } from '@/lib/cn'

// "Fotos y estado actual" de la ficha: cómo está el vehículo hoy, el punto de partida del acta de entrega. Solo el
// administrador lo actualiza; cada cambio es una versión nueva y las anteriores quedan en el historial.
export function EstadoActual({ v, versiones, actas }: { v: any; versiones: any[]; actas: any[] }) {
  const router = useRouter()
  const { pendiente, correr } = useAccion()
  const [vista, setVista] = useState(0)
  const [editando, setEditando] = useState<null | { checklist: any; fotos: string[]; nuevas: File[]; observaciones: string }>(null)
  const [comparando, setComparando] = useState<null | { acta: any; fotos: Set<string>; conservar: boolean }>(null)
  const clave = `estado-descartado-${v.placa}`
  const [descartada, setDescartada] = useState<string | null>(() => {
    try { return typeof window === 'undefined' ? null : localStorage.getItem(clave) } catch { return null }
  })

  const actual = versiones[0] ?? null
  const version = versiones[vista] ?? null
  const candidata = actaMasReciente(actas, actual)
  const ofrecer = candidata && candidata.id !== descartada

  const enviar = (fd: FormData, exito: string, alTerminar: () => void) =>
    correr(() => guardarEstadoActualAccion(v.placa, fd), exito).then((r) => {
      if (r === null) return
      alTerminar()
      setVista(0)
      router.refresh()
    })

  const guardar = () => {
    if (!editando) return
    const fd = new FormData()
    fd.set('checklist', JSON.stringify(editando.checklist))
    fd.set('observaciones', editando.observaciones)
    editando.fotos.forEach((f) => fd.append('foto_existente', f))
    editando.nuevas.forEach((f) => fd.append('foto', f))
    enviar(fd, 'Estado actual guardado.', () => setEditando(null))
  }

  const actualizarDesdeActa = () => {
    if (!comparando) return
    const fotos = [...new Set([...(comparando.conservar ? actual?.fotos ?? [] : []), ...comparando.fotos])]
    const fd = new FormData()
    fd.set('checklist', JSON.stringify(checklistDesde(comparando.acta.checklist)))
    fd.set('observaciones', [actual?.observaciones, `Actualizado desde el acta ${tipoActaFrase(comparando.acta)} ${numActa(comparando.acta)}.`].filter(Boolean).join(' '))
    fotos.forEach((f) => fd.append('foto_existente', f))
    enviar(fd, 'Estado actual actualizado con el acta.', () => setComparando(null))
  }

  const descartar = () => {
    try { localStorage.setItem(clave, candidata.id) } catch { /* sin almacenamiento: se vuelve a ofrecer */ }
    setDescartada(candidata.id)
    setComparando(null)
  }

  const setParte = (item: string, parte: string, campo: string, valor: string) => setEditando((e) => e && ({
    ...e,
    checklist: { ...e.checklist, [item]: { ...e.checklist[item], partes: { ...e.checklist[item].partes, [parte]: { ...e.checklist[item].partes[parte], [campo]: valor } } } },
  }))

  const novedades = version ? novedadesActa(version.checklist) : []
  const texto = version ? textoEstadoActual(v, version) : ''

  return (
    <Tarjeta className="mt-4">
      <TituloTarjeta titulo={<span className="flex items-center gap-2"><Camera className="size-4 text-petroleo-600" /> Fotos y estado actual</span>}
        detalle="Punto de partida para la próxima entrega"
        accion={
          <Boton tamano="sm" onClick={() => setEditando({ checklist: checklistDesde(actual?.checklist), fotos: actual?.fotos ?? [], nuevas: [], observaciones: actual?.observaciones ?? '' })}>
            {actual ? <Pencil className="size-3.5" /> : <Plus className="size-3.5" />} {actual ? 'Actualizar' : 'Registrar'}
          </Boton>
        } />
      <div className="px-5 pb-5">
        {ofrecer && (
          <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-sky-900">
              Hay un acta más reciente: <strong>{tipoActa(candidata)} {numActa(candidata)}</strong> del {formatDate(candidata.fecha)}. ¿Actualizar el estado actual con ella?
            </p>
            <div className="flex gap-2 shrink-0">
              <Boton tamano="sm" variante="secundario" onClick={descartar}>Ahora no</Boton>
              <Boton tamano="sm" onClick={() => setComparando({ acta: candidata, fotos: new Set(fotosDeActa(candidata)), conservar: false })}>
                <GitCompareArrows className="size-3.5" /> Ver diferencias
              </Boton>
            </div>
          </div>
        )}

        {!version ? (
          <Vacio icono={Camera} titulo="Sin estado actual registrado">
            Regístralo con fotos y el checklist para tener el punto de partida antes de entregarlo. Las actas de entrega arrancan desde aquí.
          </Vacio>
        ) : (
          <>
            <p className="text-xs text-tinta-suave mb-3">
              {vista === 0 ? 'Actualizado' : <strong className="text-amber-700">Versión anterior, del</strong>} el {formatDate(String(version.created_at).slice(0, 10))}
              {version.creado_por_email ? ` por ${version.creado_por_email}` : ''}
              {vista > 0 && <button onClick={() => setVista(0)} className="ml-2 font-bold text-petroleo-700 underline">Ver el actual</button>}
            </p>

            {version.fotos?.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                {version.fotos.map((p: string) => (
                  <a key={p} href={urlArchivo(p)} target="_blank" rel="noreferrer" className="block group overflow-hidden rounded-lg border border-borde">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={urlArchivo(p)} alt="Foto del vehículo" loading="lazy" className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition-transform" />
                  </a>
                ))}
              </div>
            ) : <p className="text-sm text-tinta-tenue mb-4">Sin fotos.</p>}

            <div className={cn('rounded-xl border px-4 py-3', novedades.length ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200')}>
              {novedades.length === 0 ? (
                <p className="text-sm text-emerald-800"><strong>Sin novedades:</strong> todo el checklist está en buen estado.</p>
              ) : (
                <>
                  <p className="text-sm font-bold text-amber-800 mb-1.5">Detalles que tiene hoy ({novedades.length})</p>
                  <ul className="flex flex-col gap-1">
                    {novedades.map((n) => (
                      <li key={`${n.item}|${n.parte}`} className="flex items-center gap-2 text-sm text-tinta">
                        <span className={cn('text-[11px] font-bold px-1.5 py-0.5 rounded border', ESTADO_COLOR[n.estado])}>{n.estado}</span>
                        {n.item} › {n.parte}{n.obs ? ` — ${n.obs}` : ''}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {version.observaciones && <p className="text-xs text-tinta-suave mt-2">Observaciones: {version.observaciones}</p>}
            </div>

            <details className="mt-3 group">
              <summary className="text-xs font-bold text-tinta-suave cursor-pointer select-none">Ver checklist completo</summary>
              <div className="mt-2"><ChecklistVista checklist={version.checklist} /></div>
            </details>

            <div className="flex flex-wrap items-center gap-2 mt-4">
              <span className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mr-1">Avisar al cliente</span>
              <a href={waTextUrl(texto)} target="_blank" rel="noreferrer" className={estiloBoton({ variante: 'secundario', tamano: 'sm' })}><MessageCircle className="size-3.5" /> WhatsApp</a>
              <a href={gmailTextUrl(`Estado actual del vehículo ${v.placa} — Rentandes`, texto)} target="_blank" rel="noreferrer" className={estiloBoton({ variante: 'secundario', tamano: 'sm' })}><Mail className="size-3.5" /> Gmail</a>
            </div>

            {versiones.length > 1 && (
              <details className="mt-4">
                <summary className="text-xs font-bold text-tinta-suave cursor-pointer select-none">Historial ({versiones.length - 1} versiones anteriores)</summary>
                <ul className="mt-2 flex flex-col gap-1">
                  {versiones.slice(1).map((x, i) => (
                    <li key={x.id}>
                      <button onClick={() => setVista(i + 1)} className={cn('text-xs', vista === i + 1 ? 'font-bold text-tinta' : 'text-petroleo-700 underline')}>
                        {formatDate(String(x.created_at).slice(0, 10))}{x.creado_por_email ? ` · ${x.creado_por_email}` : ''} · {novedadesActa(x.checklist).length} novedad(es) · {x.fotos?.length || 0} foto(s)
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </div>

      <Modal abierto={!!comparando} onCerrar={() => !pendiente && setComparando(null)} bloquear={pendiente} ancho="xl"
        titulo={comparando ? `Actualizar con ${tipoActaFrase(comparando.acta)} ${numActa(comparando.acta)}` : ''}
        descripcion={comparando ? `Acta del ${formatDate(comparando.acta.fecha)}${comparando.acta.cliente ? ` (${comparando.acta.cliente})` : ''} frente al estado actual${actual ? ` del ${formatDate(String(actual.created_at).slice(0, 10))}` : ''}.` : undefined}
        pie={<>
          <Boton variante="secundario" onClick={descartar} disabled={pendiente}>No actualizar</Boton>
          <Boton onClick={actualizarDesdeActa} cargando={pendiente}>Actualizar estado actual</Boton>
        </>}>
        {comparando && <Comparacion comparando={comparando} setComparando={setComparando} actual={actual} />}
      </Modal>

      <Modal abierto={!!editando} onCerrar={() => setEditando(null)} bloquear ancho="xl" titulo={`Estado actual — ${v.placa}`}
        descripcion="Al guardar queda como el estado actual; el anterior se conserva en el historial."
        pie={<>
          <Boton variante="secundario" onClick={() => setEditando(null)} disabled={pendiente}>Cancelar</Boton>
          <Boton onClick={guardar} cargando={pendiente}>Guardar estado actual</Boton>
        </>}>
        {editando && (
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mb-2">Fotos</p>
              {editando.fotos.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-2">
                  {editando.fotos.map((p) => (
                    <div key={p} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={urlArchivo(p)} alt="Foto actual" className="w-full aspect-[4/3] object-cover rounded-lg border border-borde" />
                      <button type="button" title="Quitar esta foto" onClick={() => setEditando((e) => e && ({ ...e, fotos: e.fotos.filter((x) => x !== p) }))}
                        className="absolute top-1 right-1 size-6 rounded-full bg-white/90 border border-borde text-tinta flex items-center justify-center"><X className="size-3.5" /></button>
                    </div>
                  ))}
                </div>
              )}
              <PhotoPicker fotos={editando.nuevas} onChange={(nuevas) => setEditando((e) => e && ({ ...e, nuevas }))} onError={(m) => toast.error(m)} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mb-2">Checklist</p>
              <ChecklistEditor checklist={editando.checklist} setParte={setParte} />
            </div>
            <Campo etiqueta="Observaciones">
              <Area rows={2} value={editando.observaciones} placeholder="Ej.: tapicería trasera manchada, pendiente de lavado"
                onChange={(e) => setEditando((x) => x && ({ ...x, observaciones: e.target.value }))} />
            </Campo>
          </div>
        )}
      </Modal>
    </Tarjeta>
  )
}

function Comparacion({ comparando, setComparando, actual }: { comparando: { acta: any; fotos: Set<string>; conservar: boolean }; setComparando: (f: (c: any) => any) => void; actual: any }) {
  const cambios = diferenciasChecklist(actual?.checklist, comparando.acta.checklist)
  const fotosActa = fotosDeActa(comparando.acta)
  const marca = (e: any) => <span className={cn('text-[11px] font-bold px-1.5 py-0.5 rounded border', ESTADO_COLOR[e.estado])}>{e.estado}</span>
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mb-2">Diferencias en el checklist ({cambios.length})</p>
        {cambios.length === 0 ? <Aviso tono="exito">El checklist del acta es igual al estado actual.</Aviso> : (
          <ul className="flex flex-col gap-1.5">
            {cambios.map((c) => (
              <li key={`${c.item}|${c.parte}`} className="text-sm text-tinta flex flex-wrap items-center gap-1.5">
                <span className="font-semibold">{c.item} › {c.parte}:</span>
                {marca(c.antes)}{c.antes.obs ? <span className="text-xs text-tinta-suave">{c.antes.obs}</span> : null}
                <span className="text-tinta-tenue">→</span>
                {marca(c.despues)}{c.despues.obs ? <span className="text-xs text-tinta-suave">{c.despues.obs}</span> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mb-2">Fotos del acta: marca las que quedan en el estado actual</p>
        {fotosActa.length === 0 ? <p className="text-sm text-tinta-tenue">El acta no tiene fotos.</p> : (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {fotosActa.map((p) => {
              const on = comparando.fotos.has(p)
              const alternar = () => setComparando((c: any) => { const f = new Set(c.fotos); if (f.has(p)) f.delete(p); else f.add(p); return { ...c, fotos: f } })
              return (
                <button key={p} type="button" onClick={alternar} className={cn('relative rounded-lg overflow-hidden border-2 transition', on ? 'border-petroleo-500' : 'border-transparent opacity-45')}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urlArchivo(p)} alt="Foto del acta" className="w-full aspect-[4/3] object-cover" />
                  <span className={cn('absolute top-1 right-1 size-5 rounded-full flex items-center justify-center', on ? 'bg-petroleo-600 text-white' : 'bg-white text-transparent border border-borde')}><Check className="size-3" /></span>
                </button>
              )
            })}
          </div>
        )}
        {actual?.fotos?.length > 0 && (
          <label className="flex items-center gap-2 mt-3 text-sm text-tinta">
            <input type="checkbox" checked={comparando.conservar} onChange={(e) => setComparando((c: any) => ({ ...c, conservar: e.target.checked }))} />
            Conservar también las {actual.fotos.length} fotos del estado actual
          </label>
        )}
      </div>
    </div>
  )
}
