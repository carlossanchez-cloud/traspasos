'use client'
import { useEffect, useState } from 'react'
import { Trash2, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada, Selector } from '@/components/ui/campo'
import { useAccion } from '@/components/comun/usar-accion'
import { requiresKmUpdate } from '@/lib/dominio/kmGuard'
import { MTO_ITEMS, itemPct, overallMtoPct } from '@/lib/dominio/maintenance'
import { cn } from '@/lib/cn'
import { guardarVehiculoAccion, eliminarVehiculoAccion } from '@/app/(app)/sustitutos/acciones'

const ESTADOS = ['Disponible', 'En proceso de entrega', 'Asignado', 'En proceso de recepción', 'Taller']
const NIVELES = ['Lleno', '3/4', '1/2', '1/4', 'Reserva']
const TIPOS = ['Automóvil', 'Camioneta', 'Pickup']

export type FormVehiculo = Record<string, any>
export const VACIO: FormVehiculo = {
  placa: '', modelo: '', tipo_vehiculo: 'Automóvil', ciudad: '', estado: 'Disponible',
  cliente: '', admin_flota: '', fecha_inicio: '', fecha_fin: '', placa_sustituida: '', novedades_asignacion: '',
  soat: '', rtm: '', seguro_activo: true, aseguradora: '', nivel_combustible: 'Lleno',
  km_actual: 0, km_ultimo_mto: 0, frecuencia_mto: 10000, observaciones: '', nombre_ubicacion: '', ubicacion: '', mto_detalle: null,
}

// Crear o editar un vehiculo (solo administrador; los demas lo ven sin poder cambiarlo).
export function FormularioVehiculo({ abierto, inicial, ciudades, soloLectura, onCerrar }: {
  abierto: boolean; inicial: FormVehiculo | null; ciudades: string[]; soloLectura: boolean; onCerrar: () => void
}) {
  const editando = Boolean(inicial?.id)
  const [f, setF] = useState<FormVehiculo>(VACIO)
  const [foto, setFoto] = useState<File | null>(null)
  const [pedirKm, setPedirKm] = useState(false)
  const [km, setKm] = useState('')
  const [borrar, setBorrar] = useState(false)
  const { pendiente, correr } = useAccion()

  useEffect(() => {
    if (abierto) { setF({ ...VACIO, ciudad: ciudades[0] ?? '', ...(inicial ?? {}) }); setFoto(null); setBorrar(false) }
  }, [abierto, inicial, ciudades])

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }))
  const conCliente = f.estado !== 'Disponible' && f.estado !== 'Taller'

  const guardar = async (datos = f) => {
    if (editando && requiresKmUpdate(inicial!.estado, datos.estado, inicial!.km_actual, datos.km_actual)) {
      setKm(String(datos.km_actual)); setPedirKm(true); return
    }
    const fd = new FormData()
    for (const [k, v] of Object.entries(datos)) {
      if (['id', 'created_at', 'updated_at', 'fecha_estado', 'foto_path', 'mto_detalle'].includes(k)) continue
      fd.set(k, v === null || v === undefined ? '' : String(v))
    }
    if (datos.mto_detalle) fd.set('mto_detalle', JSON.stringify(datos.mto_detalle))
    if (foto) fd.set('foto', foto)
    const ok = await correr(() => guardarVehiculoAccion(inicial?.id ?? null, fd), editando ? 'Vehículo actualizado.' : 'Vehículo agregado.')
    if (ok !== null) onCerrar()
  }

  const eliminar = async () => {
    const ok = await correr(() => eliminarVehiculoAccion(inicial!.id), 'Vehículo eliminado.')
    if (ok !== null) onCerrar()
  }

  const ro = soloLectura
  return (
    <>
      <Modal abierto={abierto && !pedirKm && !borrar} onCerrar={onCerrar} ancho="lg" bloquear={pendiente || !ro}
        titulo={editando ? (ro ? f.placa : `Editar ${f.placa}`) : 'Nuevo vehículo'}
        descripcion={editando ? f.modelo : 'Registra un vehículo de la flota de sustitutos.'}
        pie={ro ? <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton> : <>
          {editando && <Boton variante="peligroSuave" className="mr-auto" onClick={() => setBorrar(true)}><Trash2 className="size-4" /> Eliminar</Boton>}
          <Boton variante="secundario" onClick={onCerrar} disabled={pendiente}>Cancelar</Boton>
          <Boton onClick={() => guardar()} cargando={pendiente}>Guardar</Boton>
        </>}>
        <fieldset disabled={ro} className="grid sm:grid-cols-2 gap-4">
          <Campo etiqueta="Placa" htmlFor="v-placa" obligatorio><Entrada id="v-placa" value={f.placa} onChange={set('placa')} className="uppercase font-mono" /></Campo>
          <Campo etiqueta="Modelo" htmlFor="v-modelo" obligatorio><Entrada id="v-modelo" value={f.modelo} onChange={set('modelo')} placeholder="Ej.: JAC T8 2023 MT 4X4" /></Campo>
          <Campo etiqueta="Tipo de vehículo" htmlFor="v-tipo"><Selector id="v-tipo" value={f.tipo_vehiculo} onChange={set('tipo_vehiculo')}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</Selector></Campo>
          <Campo etiqueta="Ciudad" htmlFor="v-ciudad" obligatorio><Selector id="v-ciudad" value={f.ciudad} onChange={set('ciudad')}>{ciudades.map((c) => <option key={c}>{c}</option>)}</Selector></Campo>
          <Campo etiqueta="Estado" htmlFor="v-estado"><Selector id="v-estado" value={f.estado} onChange={set('estado')}>{ESTADOS.map((e) => <option key={e}>{e}</option>)}</Selector></Campo>
          <Campo etiqueta="Kilometraje actual" htmlFor="v-km"><Entrada id="v-km" type="number" min={0} value={f.km_actual} onChange={set('km_actual')} /></Campo>
          {conCliente && <>
            <Campo etiqueta="Cliente" htmlFor="v-cliente"><Entrada id="v-cliente" value={f.cliente ?? ''} onChange={set('cliente')} /></Campo>
            <Campo etiqueta="Administrador de flota" htmlFor="v-admin"><Entrada id="v-admin" value={f.admin_flota ?? ''} onChange={set('admin_flota')} /></Campo>
            <Campo etiqueta="Placa sustituida" htmlFor="v-sust"><Entrada id="v-sust" value={f.placa_sustituida ?? ''} onChange={set('placa_sustituida')} className="uppercase font-mono" /></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Inicio" htmlFor="v-ini"><Entrada id="v-ini" type="date" value={f.fecha_inicio ?? ''} onChange={set('fecha_inicio')} /></Campo>
              <Campo etiqueta="Devolución" htmlFor="v-fin"><Entrada id="v-fin" type="date" value={f.fecha_fin ?? ''} onChange={set('fecha_fin')} /></Campo>
            </div>
          </>}
          <Campo etiqueta="Nivel de combustible" htmlFor="v-comb"><Selector id="v-comb" value={f.nivel_combustible} onChange={set('nivel_combustible')}>{NIVELES.map((n) => <option key={n}>{n}</option>)}</Selector></Campo>
          <Campo etiqueta="Aseguradora" htmlFor="v-aseg"><Entrada id="v-aseg" value={f.aseguradora ?? ''} onChange={set('aseguradora')} /></Campo>
          <Campo etiqueta="SOAT vence" htmlFor="v-soat"><Entrada id="v-soat" type="date" value={f.soat ?? ''} onChange={set('soat')} /></Campo>
          <Campo etiqueta="Tecnomecánica vence" htmlFor="v-rtm"><Entrada id="v-rtm" type="date" value={f.rtm ?? ''} onChange={set('rtm')} /></Campo>
          <Campo etiqueta="Ubicación (nombre)" htmlFor="v-ubn"><Entrada id="v-ubn" value={f.nombre_ubicacion ?? ''} onChange={set('nombre_ubicacion')} placeholder="Ej.: Parqueadero Calle 80" /></Campo>
          <Campo etiqueta="Coordenadas" htmlFor="v-ub" ayuda="Latitud, longitud (para el mapa)."><Entrada id="v-ub" value={f.ubicacion ?? ''} onChange={set('ubicacion')} placeholder="4.65, -74.10" /></Campo>
          <Campo etiqueta="Observaciones" htmlFor="v-obs" className="sm:col-span-2"><Area id="v-obs" value={f.observaciones ?? ''} onChange={set('observaciones')} rows={2} /></Campo>
        </fieldset>

        {!ro && (
          <label className="mt-5 flex items-center gap-3 p-3 rounded-control border border-dashed border-borde-fuerte cursor-pointer hover:bg-fondo">
            <ImagePlus className="size-5 text-menta-700" />
            <span className="text-sm text-tinta-suave flex-1">{foto ? <b className="text-tinta">{foto.name}</b> : 'Foto real del vehículo (opcional; se ve en la ficha)'}</span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => {
              const a = e.target.files?.[0]
              if (!a) return
              if (!a.type.startsWith('image/') || a.size > 8 * 1024 * 1024) { toast.error('La foto debe ser una imagen de máximo 8 MB.'); return }
              setFoto(a)
            }} />
          </label>
        )}

        {editando && <Mantenimiento detalle={f.mto_detalle} km={Number(f.km_actual) || 0} soloLectura={ro}
          onCambio={(d) => setF((x) => ({ ...x, mto_detalle: d }))} />}
      </Modal>

      <Modal abierto={pedirKm} onCerrar={() => setPedirKm(false)} titulo="Actualizar kilometraje"
        pie={<>
          <Boton variante="secundario" onClick={() => setPedirKm(false)}>Cancelar</Boton>
          <Boton cargando={pendiente} onClick={() => {
            if (km === '' || Number(km) === Number(inicial?.km_actual)) { toast.error('Ingresa un kilometraje distinto al anterior.'); return }
            const nuevo = { ...f, km_actual: Number(km) }
            setF(nuevo); setPedirKm(false); guardar(nuevo)
          }}>Confirmar y guardar</Boton>
        </>}>
        <p className="text-sm text-tinta-suave mb-3"><b className="text-tinta">{f.placa}</b> pasa de Asignado a Disponible. Ingresa el kilometraje actual (no puede quedar igual al anterior).</p>
        <Entrada type="number" autoFocus value={km} onChange={(e) => setKm(e.target.value)} aria-label="Kilometraje actual" />
      </Modal>

      <Modal abierto={borrar} onCerrar={() => setBorrar(false)} titulo="Eliminar vehículo"
        pie={<><Boton variante="secundario" onClick={() => setBorrar(false)}>Volver</Boton><Boton variante="peligro" cargando={pendiente} onClick={eliminar}>Eliminar</Boton></>}>
        <p className="text-sm text-tinta-suave">¿Eliminar <b className="text-tinta">{f.placa}</b>? Esta acción no se puede deshacer.</p>
      </Modal>
    </>
  )
}

function Mantenimiento({ detalle, km, soloLectura, onCambio }: { detalle: any; km: number; soloLectura: boolean; onCambio: (d: any) => void }) {
  const total = overallMtoPct(detalle, km)
  const set = (k: string, campo: string, valor: string) => onCambio({ ...detalle, [k]: { ...(detalle?.[k] || {}), [campo]: valor === '' ? '' : Number(valor) } })
  const color = (p: number) => (p >= 90 ? 'bg-red-500' : p >= 70 ? 'bg-amber-500' : 'bg-menta-500')
  return (
    <div className="mt-6 pt-5 border-t border-borde">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-bold text-tinta">Mantenimiento detallado</p>
        <span className={cn('text-xs font-extrabold', total >= 90 ? 'text-red-600' : total >= 70 ? 'text-amber-600' : 'text-menta-700')}>{total}% de desgaste general</span>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {MTO_ITEMS.map((it) => {
          const d = detalle?.[it.key] || {}
          const p = itemPct(it, detalle, km)
          return (
            <div key={it.key} className="border border-borde rounded-control p-3">
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span className="font-semibold text-tinta">{it.label} <span className="text-tinta-tenue font-normal">({Math.round(it.peso * 100)}%)</span></span>
                <span className="text-xs font-bold text-tinta-suave">{p}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-petroleo-50 mb-2"><div className={cn('h-1.5 rounded-full', color(p))} style={{ width: `${p}%` }} /></div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-tinta-tenue">Km último cambio
                  <Entrada type="number" disabled={soloLectura} value={d.km ?? ''} onChange={(e) => set(it.key, 'km', e.target.value)} className="h-8 mt-0.5" />
                </label>
                <label className="text-[11px] text-tinta-tenue">Frecuencia (km)
                  <Entrada type="number" disabled={soloLectura} value={d.frecuencia ?? it.defaultFrecuencia} onChange={(e) => set(it.key, 'frecuencia', e.target.value)} className="h-8 mt-0.5" />
                </label>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
