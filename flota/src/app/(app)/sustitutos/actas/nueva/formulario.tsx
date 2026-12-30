'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Camera, ClipboardList, FileSignature, ImagePlus, Info, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada, Selector } from '@/components/ui/campo'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Aviso } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { ChecklistEditor } from '@/components/actas/checklist'
import { FotoRecorrido } from '@/components/actas/recorrido'
import { PhotoPicker } from '@/components/actas/foto-picker'
import { FirmaPad } from '@/components/actas/firma-pad'
import { FotoVehiculo } from '@/components/vehiculos/foto-vehiculo'
import { FOTOS_RECORRIDO, emptyChecklist, novedadesConFoto } from '@/lib/dominio/actaChecklist'
import { entregaAbierta, numActa, tipoActa } from '@/lib/dominio/ciclosActas'
import { checklistDesde } from '@/lib/dominio/estadoActual'
import { formatDate, todayISO } from '@/lib/dominio/format'
import { cn } from '@/lib/cn'
import { crearActaAccion } from '../acciones'

const NIVELES = ['Lleno', '3/4', '1/2', '1/4', 'Reserva']

export function FormularioActa({ vehiculos, actas, estados, tipo, placaInicial }: {
  vehiculos: any[]; actas: any[]; estados: Record<string, { checklist: any; created_at: string }>; tipo: 'Entrega' | 'Recibido'; placaInicial: string | null
}) {
  const router = useRouter()
  const libres = vehiculos.filter((v) => !entregaAbierta(actas, v.placa))
  const [placa, setPlaca] = useState(placaInicial ?? (tipo === 'Entrega' ? libres[0]?.placa : '') ?? '')
  const v = vehiculos.find((x) => x.placa === placa)
  const abierta = placa ? entregaAbierta(actas, placa) : null
  const [f, setF] = useState({ cliente: '', conductor: '', fecha: todayISO(), kilometraje: '', nivel_combustible: 'Lleno', observaciones: '' })
  const [checklist, setChecklist] = useState<any>(emptyChecklist())
  const [recorrido, setRecorrido] = useState<Record<string, File | undefined>>({})
  const [novedad, setNovedad] = useState<Record<string, File | undefined>>({})
  const [adicionales, setAdicionales] = useState<File[]>([])
  const [firma, setFirma] = useState<File | null>(null)
  const { pendiente, correr } = useAccion()

  // Al elegir la placa: el cliente sale de la asignacion (o de la entrega que cierra este recibido) y el checklist
  // de una entrega arranca con el estado actual del vehiculo.
  useEffect(() => {
    const e = tipo === 'Recibido' ? abierta : null
    setF((x) => ({ ...x, cliente: e?.cliente || v?.cliente || '', conductor: e?.conductor || '', kilometraje: v?.km_actual ? String(v.km_actual) : '', nivel_combustible: v?.nivel_combustible || 'Lleno' }))
    setChecklist(tipo === 'Entrega' && estados[placa] ? checklistDesde(estados[placa].checklist) : emptyChecklist())
  }, [placa]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }))
  const setParte = (item: string, parte: string, campo: string, valor: string) => setChecklist((c: any) => ({
    ...c, [item]: { ...c[item], partes: { ...c[item].partes, [parte]: { ...c[item].partes[parte], [campo]: valor } } },
  }))
  const novedades = useMemo(() => novedadesConFoto(checklist), [checklist])
  const tomadas = FOTOS_RECORRIDO.filter((x) => recorrido[x.key]).length

  const guardar = async () => {
    if (!placa || !f.cliente.trim()) { toast.error('Placa y cliente son obligatorios.'); return }
    if (tipo === 'Entrega' && abierta) { toast.error(`${placa} tiene la entrega ${numActa(abierta)} sin recibido.`); return }
    const faltan = FOTOS_RECORRIDO.filter((x) => !recorrido[x.key])
    if (faltan.length) { toast.error(`Faltan fotos del recorrido: ${faltan.map((x) => x.label).join(', ')}.`); return }
    const sinFoto = novedades.filter((n) => !novedad[n.key])
    if (sinFoto.length) { toast.error(`Falta la foto de: ${sinFoto.map((n) => n.parte).join(', ')}.`); return }
    if (!firma) { toast.error('Falta la firma del gestor de flota.'); return }
    const fd = new FormData()
    fd.set('tipo', tipo); fd.set('placa', placa)
    Object.entries(f).forEach(([k, val]) => fd.set(k, val))
    fd.set('checklist', JSON.stringify(checklist))
    FOTOS_RECORRIDO.forEach((x) => fd.set(`recorrido:${x.key}`, recorrido[x.key]!))
    novedades.forEach((n) => fd.set(`novedad:${n.key}`, novedad[n.key]!))
    adicionales.forEach((a) => fd.append('adicional', a))
    fd.set('firma', firma)
    const r = await correr(() => crearActaAccion(fd), 'Acta guardada. Ya puedes enviarla al cliente para su firma.')
    if (r) router.push(`/sustitutos/actas?ver=${r.id}&enviar=1`)
  }

  return (
    <div className="max-w-3xl">
      <Link href="/sustitutos/actas" className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta-suave hover:text-tinta mb-3"><ArrowLeft className="size-4" /> Actas</Link>
      <h1 className="text-2xl font-extrabold text-petroleo-800">Nueva acta: {tipoActa({ tipo })}</h1>
      <p className="text-sm text-tinta-suave mt-1 mb-5">Llena los datos, revisa el vehículo, toma las fotos y firma. Después se la envías al cliente para que firme.</p>

      <div className="flex flex-col gap-4">
        <Paso n={1} titulo="Vehículo y cliente" icono={Info}>
          <div className="flex items-center gap-4 mb-4 p-3 rounded-control bg-fondo border border-borde">
            {v ? <FotoVehiculo v={v} soloRender className="w-28 h-16" /> : <div className="w-28 h-16" />}
            <div className="flex-1 min-w-0">
              {tipo === 'Recibido' || placaInicial ? (
                <p className="font-mono text-xl font-bold text-petroleo-800">{placa || '—'}</p>
              ) : (
                <Selector value={placa} onChange={(e) => setPlaca(e.target.value)} aria-label="Placa" className="font-mono font-bold">
                  {vehiculos.map((x) => { const ab = entregaAbierta(actas, x.placa); return <option key={x.placa} value={x.placa} disabled={!!ab}>{ab ? `${x.placa} — pendiente de recibir` : `${x.placa} · ${x.estado}`}</option> })}
                </Selector>
              )}
              <p className="text-xs text-tinta-suave mt-1 truncate">{v?.modelo}{v ? ` · ${v.ciudad}` : ''}</p>
            </div>
          </div>
          {tipo === 'Entrega' && abierta && <Aviso tono="peligro" className="mb-4">Esta placa tiene la entrega <b>{numActa(abierta)}</b> del {formatDate(abierta.fecha)} sin recibido. Primero haz el recibido.</Aviso>}
          {tipo === 'Recibido' && (abierta
            ? <Aviso tono="exito" className="mb-4">Esta acta cierra la entrega <b>{numActa(abierta)}</b> del {formatDate(abierta.fecha)} ({abierta.cliente}).</Aviso>
            : <Aviso tono="aviso" className="mb-4">Esta placa no tiene una entrega abierta en la app: el recibido quedará suelto.</Aviso>)}
          <div className="grid sm:grid-cols-2 gap-4">
            <Campo etiqueta="Cliente" htmlFor="a-cliente" obligatorio><Entrada id="a-cliente" value={f.cliente} onChange={set('cliente')} /></Campo>
            <Campo etiqueta="Conductor" htmlFor="a-cond"><Entrada id="a-cond" value={f.conductor} onChange={set('conductor')} /></Campo>
            <Campo etiqueta="Fecha" htmlFor="a-fecha"><Entrada id="a-fecha" type="date" value={f.fecha} onChange={set('fecha')} /></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Kilometraje" htmlFor="a-km"><Entrada id="a-km" type="number" min={0} value={f.kilometraje} onChange={set('kilometraje')} /></Campo>
              <Campo etiqueta="Combustible" htmlFor="a-comb"><Selector id="a-comb" value={f.nivel_combustible} onChange={set('nivel_combustible')}>{NIVELES.map((n) => <option key={n}>{n}</option>)}</Selector></Campo>
            </div>
          </div>
        </Paso>

        <Paso n={2} titulo="Checklist del vehículo" icono={ClipboardList} detalle="Abre cada grupo y marca lo que tenga novedad.">
          {tipo === 'Entrega' && estados[placa] && <Aviso className="mb-3">Arranca con el <b>estado actual</b> del vehículo del {formatDate(estados[placa].created_at.slice(0, 10))}. Confirma o corrige lo que cambió.</Aviso>}
          <ChecklistEditor checklist={checklist} setParte={setParte} />
        </Paso>

        <Paso n={3} titulo="Fotos" icono={Camera} detalle={`Recorrido ${tomadas} de ${FOTOS_RECORRIDO.length}${novedades.length ? ` · ${novedades.length} novedad(es) con foto` : ''}`}>
          <FotoRecorrido fotos={recorrido} setFotos={setRecorrido} onError={(m) => toast.error(m)} />
          {novedades.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue">Fotos de las novedades (obligatorias)</p>
              {novedades.map((n) => (
                <div key={n.key} className={cn('rounded-control border p-3', novedad[n.key] ? 'border-menta-300 bg-menta-50' : 'border-amber-300 bg-amber-50')}>
                  <p className="text-sm text-tinta mb-2">{novedad[n.key] ? '✓ ' : ''}Foto de <b>{n.parte}</b> <span className="text-tinta-suave">({n.item})</span>{n.obs ? <>: {n.obs}</> : <>, marcado <b>{n.estado}</b></>}.</p>
                  <PhotoPicker single fotos={novedad[n.key] ? [novedad[n.key]!] : []} onChange={(fs) => setNovedad((m) => ({ ...m, [n.key]: fs[0] }))} onError={(m) => toast.error(m)} />
                </div>
              ))}
            </div>
          )}
          <div className="mt-4">
            <p className="text-xs font-bold uppercase tracking-wide text-tinta-tenue mb-2 flex items-center gap-1.5"><ImagePlus className="size-3.5" /> Fotos adicionales (opcional)</p>
            <PhotoPicker fotos={adicionales} onChange={setAdicionales} onError={(m) => toast.error(m)} />
          </div>
        </Paso>

        <Paso n={4} titulo="Firma del gestor de flota" icono={FileSignature}>
          <FirmaPad onChange={setFirma} />
          <Campo etiqueta="Observaciones generales" htmlFor="a-obs" className="mt-4"><Area id="a-obs" value={f.observaciones} onChange={set('observaciones')} rows={2} /></Campo>
        </Paso>

        <div className="sticky bottom-0 -mx-4 sm:mx-0 px-4 sm:px-0 py-3 bg-fondo/95 backdrop-blur border-t border-borde sm:border-0 flex justify-end gap-2">
          <Link href="/sustitutos/actas" className="hidden sm:inline-flex"><Boton variante="secundario" disabled={pendiente}>Cancelar</Boton></Link>
          <Boton tamano="lg" onClick={guardar} cargando={pendiente} className="w-full sm:w-auto">{!pendiente && <Save className="size-4" />} Guardar acta</Boton>
        </div>
      </div>
    </div>
  )
}

// Fuera del formulario: si se definiera adentro, cada tecla volveria a crear los pasos y se perderia la firma.
function Paso({ n, titulo, icono: I, children, detalle }: { n: number; titulo: string; icono: any; children: React.ReactNode; detalle?: React.ReactNode }) {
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
