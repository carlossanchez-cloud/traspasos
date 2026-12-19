'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ClipboardCheck, ClipboardList, Clock, Download, PackageCheck, Plus, Search, Send, Trash2, Undo2 } from 'lucide-react'
import { Boton, estiloBoton } from '@/components/ui/boton'
import { Entrada } from '@/components/ui/campo'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Pildoras, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { usePdf } from '@/components/comun/pdf-oculto'
import { EnviarEnlace } from '@/components/comun/enviar-enlace'
import { DocumentoInspeccion } from '@/components/inspecciones/documento'
import { numInspeccion, resumenInspeccion, tipoInspeccion } from '@/lib/dominio/inspecciones'
import { formatDate, todayISO } from '@/lib/dominio/format'
import { urlArchivo } from '@/lib/urls'
import { eliminarInspeccionAccion } from './acciones'

const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
type Filtro = 'todas' | 'pendientes' | 'firmadas' | 'eliminadas'

export function InspeccionesVista({ inspecciones, rol, verId, abrirEnviar }: { inspecciones: any[]; rol: string; verId: string | null; abrirEnviar: boolean }) {
  const router = useRouter()
  const puedeEditar = rol !== 'lector'
  const [buscar, setBuscar] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [viendoId, setViendoId] = useState<string | null>(abrirEnviar ? null : verId)
  const [enviando, setEnviando] = useState<any>(abrirEnviar ? inspecciones.find((i) => i.id === verId) ?? null : null)
  const [eliminando, setEliminando] = useState<any>(null)
  const { pendiente, correr } = useAccion()
  const vivas = inspecciones.filter((i) => !i.eliminada_en)
  // Una entrega queda "recibida" cuando hay un recibido posterior del mismo activo.
  const recibida = (e: any) => vivas.some((r) => r.tipo === 'Recibido' && r.activo === e.activo && r.created_at > e.created_at)
  const q = normal(buscar.trim())
  const filas = useMemo(() => inspecciones.filter((i) => {
    if (filtro === 'eliminadas' ? !i.eliminada_en : i.eliminada_en) return false
    if (filtro === 'pendientes' && i.bloqueada) return false
    if (filtro === 'firmadas' && !i.bloqueada) return false
    return !q || normal(`${numInspeccion(i)} ${i.activo} ${i.descripcion_activo ?? ''} ${i.cliente} ${i.contrato ?? ''} ${i.ciudad ?? ''}`).includes(q)
  }), [inspecciones, filtro, q])
  const viendo = inspecciones.find((i) => i.id === viendoId)
  const mes = todayISO().slice(0, 7)

  const eliminar = async () => {
    const r = await correr(() => eliminarInspeccionAccion(eliminando.id), `${numInspeccion(eliminando)} eliminada.`)
    if (r !== null) { setEliminando(null); setViendoId(null) }
  }

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Inspecciones de activos nuevos" descripcion="Entrega y recibido de los activos nuevos: estado, fotos y firma del cliente desde su celular."
        acciones={puedeEditar && <Link href="/operaciones/inspecciones-activos-nuevos/nueva" className={estiloBoton({})}><Plus className="size-4" /> Nueva inspección</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Inspecciones" valor={vivas.length} icono={ClipboardList} detalle={`${vivas.filter((i) => i.fecha?.startsWith(mes)).length} este mes`} />
        <Indicador etiqueta="Sin firma del cliente" valor={vivas.filter((i) => !i.bloqueada).length} icono={Clock} tono="ambar" />
        <Indicador etiqueta="Firmadas" valor={vivas.filter((i) => i.bloqueada).length} icono={ClipboardCheck} tono="menta" />
        <Indicador etiqueta="Con el cliente" valor={vivas.filter((i) => i.tipo === 'Entrega' && !recibida(i)).length} icono={PackageCheck} tono="azul" detalle="entregas sin recibido" />
      </div>
      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
          <Entrada value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar placa, serie, cliente, contrato…" className="pl-9" aria-label="Buscar" />
        </div>
        <Pildoras<Filtro> valor={filtro} onCambio={setFiltro} opciones={[
          { valor: 'todas', etiqueta: 'Todas' }, { valor: 'pendientes', etiqueta: 'Sin firma' }, { valor: 'firmadas', etiqueta: 'Firmadas' }, { valor: 'eliminadas', etiqueta: 'Eliminadas' },
        ]} />
      </div>
      {!filas.length ? (
        <Vacio icono={ClipboardList} titulo={inspecciones.length ? 'Nada coincide' : 'Todavía no hay inspecciones'}>
          {inspecciones.length ? 'Cambia la búsqueda o el filtro.' : 'Crea la primera con "Nueva inspección".'}
        </Vacio>
      ) : (
        <div className="flex flex-col gap-2">
          {filas.map((i) => {
            const nov = resumenInspeccion(i.checklist).novedades.length
            return (
              <Tarjeta key={i.id} className="p-4 flex flex-wrap items-center gap-3 hover:shadow-elevada transition-shadow cursor-pointer" onClick={() => setViendoId(i.id)}>
                <div className={`size-10 rounded-xl grid place-items-center shrink-0 ${i.tipo === 'Entrega' ? 'bg-sky-50 text-sky-700' : 'bg-violet-50 text-violet-700'}`}>
                  {i.tipo === 'Entrega' ? <Send className="size-5" /> : <Undo2 className="size-5" />}
                </div>
                <div className="flex-1 min-w-[200px]">
                  <p className="flex items-center gap-2 flex-wrap"><span className="font-mono font-extrabold text-petroleo-800">{i.activo}</span>
                    <span className="text-xs text-tinta-tenue">{numInspeccion(i)} · {tipoInspeccion(i.tipo)}</span></p>
                  <p className="text-sm text-tinta-suave truncate">{i.cliente}{i.descripcion_activo ? ` · ${i.descripcion_activo}` : ''}</p>
                </div>
                <span className="text-sm text-tinta-suave">{formatDate(i.fecha)}</span>
                {nov > 0 && <Etiqueta tono="aviso">{nov} novedad{nov > 1 ? 'es' : ''}</Etiqueta>}
                {i.eliminada_en ? <Etiqueta tono="peligro">Eliminada</Etiqueta> : i.bloqueada ? <Etiqueta tono="exito">Firmada</Etiqueta>
                  : puedeEditar ? <Boton variante="aviso" tamano="sm" onClick={(e) => { e.stopPropagation(); setEnviando(i) }}><Send className="size-3.5" /> Enviar para firma</Boton>
                  : <Etiqueta tono="aviso">Sin firma</Etiqueta>}
              </Tarjeta>
            )
          })}
        </div>
      )}

      <Modal abierto={!!viendo} onCerrar={() => setViendoId(null)} ancho="xl" titulo={viendo ? `${numInspeccion(viendo)} · ${tipoInspeccion(viendo.tipo)}` : ''}>
        {viendo && <Detalle i={viendo} puedeEditar={puedeEditar} esAdmin={rol === 'admin'} recibida={viendo.tipo === 'Entrega' && recibida(viendo)}
          onEnviar={() => setEnviando(viendo)} onEliminar={() => setEliminando(viendo)} onRecibir={() => router.push(`/operaciones/inspecciones-activos-nuevos/nueva?tipo=Recibido&de=${viendo.id}`)} />}
      </Modal>
      <Modal abierto={!!enviando} onCerrar={() => setEnviando(null)} titulo={enviando ? `Enviar para firma · ${numInspeccion(enviando)} · ${enviando.activo}` : ''}>
        {enviando && <EnviarEnlace ruta={`/inspeccion-publica/${enviando.id}`} asunto={`Inspección ${enviando.activo}`}
          texto={`Inspección de ${tipoInspeccion(enviando.tipo).toLowerCase()} de ${enviando.activo}, por favor revisa y firma:`}
          explicacion="El cliente abre el enlace sin iniciar sesión, ve la inspección con sus fotos (sin poder editarla) y firma con su nombre." />}
      </Modal>
      <Modal abierto={!!eliminando} onCerrar={() => setEliminando(null)} bloquear={pendiente} titulo="Eliminar inspección"
        pie={<><Boton variante="secundario" onClick={() => setEliminando(null)} disabled={pendiente}>Cancelar</Boton><Boton variante="peligro" onClick={eliminar} cargando={pendiente}>Eliminar</Boton></>}>
        <p className="text-sm text-tinta-suave">{eliminando && <>La inspección <b className="text-tinta">{numInspeccion(eliminando)}</b> de {eliminando.activo} deja de valer y su enlace de firma se desactiva. Queda en el filtro Eliminadas.</>}</p>
      </Modal>
    </div>
  )
}

function Detalle({ i, puedeEditar, esAdmin, recibida, onEnviar, onEliminar, onRecibir }: {
  i: any; puedeEditar: boolean; esAdmin: boolean; recibida: boolean; onEnviar: () => void; onEliminar: () => void; onRecibir: () => void
}) {
  const { generando, generar, oculto } = usePdf()
  const vivo = !i.eliminada_en
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-5">
        <Boton variante="secundario" tamano="sm" cargando={generando} onClick={() => generar(`${numInspeccion(i)}_${i.activo}.pdf`)}>{!generando && <Download className="size-3.5" />} PDF</Boton>
        {puedeEditar && vivo && !i.bloqueada && <Boton variante="aviso" tamano="sm" onClick={onEnviar}><Send className="size-3.5" /> Enviar para firma</Boton>}
        {puedeEditar && vivo && i.tipo === 'Entrega' && !recibida && <Boton variante="secundario" tamano="sm" onClick={onRecibir}><Undo2 className="size-3.5" /> Hacer el recibido</Boton>}
        {esAdmin && vivo && !i.bloqueada && <Boton variante="peligroSuave" tamano="sm" onClick={onEliminar} className="ml-auto"><Trash2 className="size-3.5" /> Eliminar</Boton>}
      </div>
      <DocumentoInspeccion i={i} url={urlArchivo} />
      {oculto(<div style={{ width: 900 }} className="bg-white p-10"><DocumentoInspeccion i={i} url={urlArchivo} pdf /></div>)}
    </div>
  )
}
