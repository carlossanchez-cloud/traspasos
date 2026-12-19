import Link from 'next/link'
import { Check, CheckCircle2, FileText, MapPin, Wrench, X } from 'lucide-react'
import { daysDiff, todayISO } from '@/lib/dominio/format'
import { estadoUI } from '@/lib/estados'
import { cn } from '@/lib/cn'
import { estiloBoton } from '@/components/ui/boton'
import { FotoVehiculo } from './foto-vehiculo'

type V = {
  id: string; placa: string; modelo: string; tipo_vehiculo: string; ciudad: string; estado: string
  cliente: string | null; fecha_inicio: string | null; fecha_fin: string | null; fecha_estado: string; foto_path: string | null
}

// Control interno: si la asignacion actual ya tiene acta de entrega y de recibido.
function ControlActas({ hechas }: { hechas: { entrega: boolean; recibido: boolean } }) {
  const item = (ok: boolean, texto: string) => (
    <span className={cn('flex items-center gap-1 font-semibold', ok ? 'text-menta-800' : 'text-red-600')}>
      <span className={cn('size-4 rounded-full grid place-items-center text-white', ok ? 'bg-menta-600' : 'bg-red-600')}>
        {ok ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />}
      </span>
      {texto}
    </span>
  )
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" title="Actas de esta asignación">
      {item(hechas.entrega, 'Acta de entrega')}
      {item(hechas.recibido, 'Acta de recibido')}
    </div>
  )
}

export function TarjetaVehiculo({ v, hechas, esAdmin, onAbrir, onRevisar }: {
  v: V; hechas: { entrega: boolean; recibido: boolean }; esAdmin: boolean; onAbrir: () => void; onRevisar: () => void
}) {
  const ui = estadoUI(v.estado)
  const enEstado = daysDiff(v.fecha_estado || todayISO())
  const prestado = daysDiff(v.fecha_inicio || todayISO())
  const restan = daysDiff(todayISO(), v.fecha_fin || todayISO())
  const cliente = <p className="mt-1 text-xs text-tinta-suave font-medium truncate">{v.cliente || 'Cliente sin nombre'}</p>
  const parar = (e: React.SyntheticEvent) => e.stopPropagation()

  return (
    <article role="button" tabIndex={0} onClick={onAbrir} onKeyDown={(e) => { if (e.key === 'Enter') onAbrir() }}
      className="group relative flex flex-col bg-superficie border border-borde rounded-tarjeta overflow-hidden shadow-tarjeta hover:shadow-elevada hover:-translate-y-0.5 hover:border-menta-500 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-menta-500">
      <span className={cn('absolute inset-x-0 top-0 h-1', ui.franja)} />
      <div className={cn('relative bg-gradient-to-b border-b border-borde flex items-center justify-center px-4 pt-11 pb-2', ui.fondo)}>
        <span className={cn('absolute top-3 left-3 text-[11px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-lg shadow-sm', ui.solido)}>{v.estado}</span>
        <FotoVehiculo v={v} soloRender className="w-full h-24 drop-shadow-md group-hover:scale-[1.03] transition-transform" />
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-mono text-lg font-bold text-petroleo-800 tracking-wide">{v.placa}</p>
          <span className="text-[11px] font-semibold text-tinta-tenue">{v.tipo_vehiculo}</span>
        </div>
        <p className="text-xs text-tinta-suave truncate" title={v.modelo}>{v.modelo}</p>
        <p className="mt-2 flex items-center gap-1 text-xs text-tinta-suave"><MapPin className="size-3.5" />{v.ciudad}</p>

        {v.estado === 'Asignado' && <>
          {cliente}
          <div className="mt-2 flex items-center gap-3 text-xs">
            <span className="text-tinta-suave">Prestado <b className="text-tinta">{prestado} d</b></span>
            <span className={cn('font-bold', restan < 0 ? 'text-red-600' : 'text-menta-800')}>
              {restan < 0 ? `Vencido ${Math.abs(restan)} d` : `Faltan ${restan} d`}
            </span>
          </div>
          <ControlActas hechas={hechas} />
        </>}
        {v.estado === 'En proceso de entrega' && <>
          {cliente}
          <p className="mt-2 text-xs text-amber-700">Esperando el acta de entrega firmada por el cliente.</p>
          <ControlActas hechas={hechas} />
          {!hechas.entrega && (
            <Link href={`/sustitutos/actas/nueva?placa=${encodeURIComponent(v.placa)}`} onClick={parar}
              className={cn(estiloBoton({ variante: 'aviso', tamano: 'sm' }), 'mt-3 w-full')}>Llenar acta de entrega</Link>
          )}
        </>}
        {v.estado === 'En proceso de recepción' && <>
          {cliente}
          <p className="mt-2 text-xs text-violet-700">Recibido. Falta que el administrador revise las actas.</p>
          <ControlActas hechas={hechas} />
          {esAdmin && (
            <button onClick={(e) => { parar(e); onRevisar() }}
              className={cn(estiloBoton({ tamano: 'sm' }), 'mt-3 w-full bg-violet-600 hover:bg-violet-700')}>Revisar recepción</button>
          )}
        </>}
        {v.estado === 'Disponible' && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-menta-800">
            <CheckCircle2 className="size-3.5 shrink-0" /><span>Listo para asignar · <b>{enEstado} d disponible</b></span>
          </p>
        )}
        {v.estado === 'Taller' && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-red-700">
            <Wrench className="size-3.5 shrink-0" /><span>En taller hace <b>{enEstado} d</b></span>
          </p>
        )}
        <div className="mt-auto pt-3">
          <div className="pt-3 border-t border-borde flex justify-end">
            <Link href={`/sustitutos/flota/${v.id}`} onClick={parar} className="flex items-center gap-1 text-xs font-bold text-menta-700 hover:underline">
              <FileText className="size-3.5" /> Ver ficha
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}
