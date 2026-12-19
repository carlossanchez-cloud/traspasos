'use client'
import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Camera, ClipboardList, FileSignature, Info, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada, Selector } from '@/components/ui/campo'
import { Tarjeta } from '@/components/ui/tarjeta'
import { useAccion } from '@/components/comun/usar-accion'
import { PhotoPicker } from '@/components/actas/foto-picker'
import { FirmaPad } from '@/components/actas/firma-pad'
import { ChecklistInspeccionEditor } from '@/components/inspecciones/checklist-editor'
import { CATEGORIAS_ACTIVO, MIN_FOTOS, NIVELES, checklistVacio, limpiarChecklist, tipoInspeccion } from '@/lib/dominio/inspecciones'
import { todayISO } from '@/lib/dominio/format'
import { crearInspeccionAccion } from '../acciones'

const VOLVER = '/operaciones/inspecciones-activos-nuevos'

export function FormularioInspeccion({ tipo, inicial }: { tipo: 'Entrega' | 'Recibido'; inicial: Record<string, string | null | undefined> }) {
  const router = useRouter()
  const { pendiente, correr } = useAccion()
  const [f, setF] = useState({
    activo: inicial.activo ?? '', descripcion_activo: inicial.descripcion_activo ?? '', categoria: inicial.categoria ?? CATEGORIAS_ACTIVO[0],
    cliente: inicial.cliente ?? '', contrato: inicial.contrato ?? '', ciudad: inicial.ciudad ?? '', direccion: inicial.direccion ?? '',
    fecha: todayISO(), km_horas: '', nivel_combustible: 'Lleno', observaciones: '',
  })
  const [checklist, setChecklist] = useState(checklistVacio())
  const [fotos, setFotos] = useState<File[]>([])
  const [firma, setFirma] = useState<File | null>(null)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }))

  const guardar = async () => {
    if (!f.activo.trim() || !f.cliente.trim()) { toast.error('Activo y cliente son obligatorios.'); return }
    const c = limpiarChecklist(checklist)
    if ('error' in c) { toast.error(c.error); return }
    if (fotos.length < MIN_FOTOS) { toast.error(`Toma al menos ${MIN_FOTOS} fotos del activo (llevas ${fotos.length}).`); return }
    if (!firma) { toast.error('Falta tu firma.'); return }
    const fd = new FormData()
    fd.set('tipo', tipo)
    Object.entries(f).forEach(([k, v]) => fd.set(k, v))
    fd.set('checklist', JSON.stringify(c.checklist))
    fotos.forEach((x) => fd.append('foto', x))
    fd.set('firma', firma)
    const r = await correr(() => crearInspeccionAccion(fd), 'Inspección guardada. Ya puedes enviarla al cliente para su firma.')
    if (r) router.push(`${VOLVER}?ver=${r.id}&enviar=1`)
  }

  return (
    <div className="max-w-3xl">
      <Link href={VOLVER} className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta-suave hover:text-tinta mb-3"><ArrowLeft className="size-4" /> Inspecciones</Link>
      <h1 className="text-2xl font-extrabold text-petroleo-800">Nueva inspección: {tipoInspeccion(tipo).toLowerCase()}</h1>
      <p className="text-sm text-tinta-suave mt-1 mb-5">Datos del activo, revisión, fotos y tu firma. Después se la envías al cliente para que firme desde su celular.</p>
      <div className="flex flex-col gap-4">
        <Paso n={1} titulo="Activo y cliente" icono={Info}>
          <div className="grid sm:grid-cols-2 gap-4">
            <Campo etiqueta="Placa o serie" htmlFor="i-activo" obligatorio><Entrada id="i-activo" value={f.activo} onChange={set('activo')} className="uppercase font-mono font-bold" /></Campo>
            <Campo etiqueta="Categoría" htmlFor="i-cat"><Selector id="i-cat" value={f.categoria} onChange={set('categoria')}>{CATEGORIAS_ACTIVO.map((c) => <option key={c}>{c}</option>)}</Selector></Campo>
            <Campo etiqueta="Descripción del activo" htmlFor="i-desc" className="sm:col-span-2"><Entrada id="i-desc" value={f.descripcion_activo} onChange={set('descripcion_activo')} placeholder="Ej.: Toyota Hilux 2026 4x4 blanca" /></Campo>
            <Campo etiqueta="Cliente" htmlFor="i-cliente" obligatorio><Entrada id="i-cliente" value={f.cliente} onChange={set('cliente')} /></Campo>
            <Campo etiqueta="Contrato" htmlFor="i-contrato"><Entrada id="i-contrato" value={f.contrato} onChange={set('contrato')} /></Campo>
            <Campo etiqueta="Ciudad" htmlFor="i-ciudad"><Entrada id="i-ciudad" value={f.ciudad} onChange={set('ciudad')} /></Campo>
            <Campo etiqueta="Dirección" htmlFor="i-dir"><Entrada id="i-dir" value={f.direccion} onChange={set('direccion')} /></Campo>
            <Campo etiqueta="Fecha" htmlFor="i-fecha"><Entrada id="i-fecha" type="date" value={f.fecha} onChange={set('fecha')} /></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Km u horas" htmlFor="i-km"><Entrada id="i-km" type="number" min={0} value={f.km_horas} onChange={set('km_horas')} /></Campo>
              <Campo etiqueta="Combustible" htmlFor="i-comb"><Selector id="i-comb" value={f.nivel_combustible} onChange={set('nivel_combustible')}>{NIVELES.map((n) => <option key={n}>{n}</option>)}</Selector></Campo>
            </div>
          </div>
        </Paso>
        <Paso n={2} titulo="Revisión del activo" icono={ClipboardList} detalle="Marca cada punto. Si algo tiene novedad, descríbela.">
          <ChecklistInspeccionEditor valor={checklist} onCambio={setChecklist} />
        </Paso>
        <Paso n={3} titulo="Fotos" icono={Camera} detalle={`Mínimo ${MIN_FOTOS}: frente, atrás, los dos lados y las novedades. Llevas ${fotos.length}.`}>
          <PhotoPicker fotos={fotos} onChange={setFotos} onError={(m) => toast.error(m)} />
        </Paso>
        <Paso n={4} titulo="Tu firma" icono={FileSignature}>
          <FirmaPad onChange={setFirma} />
          <Campo etiqueta="Observaciones generales" htmlFor="i-obs" className="mt-4"><Area id="i-obs" value={f.observaciones} onChange={set('observaciones')} rows={2} /></Campo>
        </Paso>
        <div className="sticky bottom-0 -mx-4 sm:mx-0 px-4 sm:px-0 py-3 bg-fondo/95 backdrop-blur border-t border-borde sm:border-0 flex justify-end gap-2">
          <Link href={VOLVER} className="hidden sm:inline-flex"><Boton variante="secundario" disabled={pendiente}>Cancelar</Boton></Link>
          <Boton tamano="lg" onClick={guardar} cargando={pendiente} className="w-full sm:w-auto">{!pendiente && <Save className="size-4" />} Guardar inspección</Boton>
        </div>
      </div>
    </div>
  )
}

function Paso({ n, titulo, icono: I, children, detalle }: { n: number; titulo: string; icono: any; children: ReactNode; detalle?: ReactNode }) {
  return (
    <Tarjeta className="p-5 sm:p-6">
      <div className="flex items-start gap-3 mb-4">
        <span className="size-8 shrink-0 rounded-full bg-petroleo-800 text-white grid place-items-center text-sm font-bold">{n}</span>
        <div className="min-w-0"><p className="font-bold text-tinta flex items-center gap-2"><I className="size-4 text-menta-600" />{titulo}</p>{detalle && <p className="text-xs text-tinta-suave mt-0.5">{detalle}</p>}</div>
      </div>
      {children}
    </Tarjeta>
  )
}
