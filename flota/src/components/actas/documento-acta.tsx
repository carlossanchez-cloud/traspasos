import { formatDate, formatKM } from '@/lib/dominio/format'
import { numActa, tipoActa } from '@/lib/dominio/ciclosActas'
import { ChecklistVista } from './checklist'
import { FotosActa, type UrlDe } from './fotos-acta'

// El acta como documento para el PDF (ancho de hoja, logo, datos, checklist, fotos y firmas). Los elementos con
// data-corte marcan donde se puede pasar a la pagina siguiente.
export function DocumentoActa({ acta, vehiculo, entrega, url, firmas }: { acta: any; vehiculo?: any; entrega?: any; url: UrlDe; firmas?: { gestor?: string | null; cliente?: string | null } }) {
  return (
    <div style={{ width: 760 }} className="bg-white text-[#0b2b29] px-10 py-9 font-sans">
      <div className="flex items-start justify-between gap-6 pb-5 border-b-2 border-menta-500" data-corte>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rentandes-logo.png" alt="rentandes" className="h-9 w-auto mb-4" />
          <p className="text-2xl font-extrabold leading-tight font-titulo">Acta: {tipoActa(acta)}</p>
          <p className="text-3xl font-extrabold font-mono tracking-wide mt-1">{acta.placa}</p>
          {vehiculo?.modelo && <p className="text-sm text-slate-500 mt-0.5">{vehiculo.modelo}</p>}
        </div>
        <div className="text-right shrink-0">
          <p className="text-[11px] font-bold uppercase text-slate-500">Acta</p>
          <p className="text-xl font-extrabold font-mono">{numActa(acta)}</p>
          <p className="text-[11px] font-bold uppercase text-slate-500 mt-2">Fecha</p>
          <p className="text-base font-bold">{formatDate(acta.fecha)}</p>
          <p className={`inline-block mt-2 text-[11px] font-bold px-2 py-0.5 rounded-full border ${acta.bloqueada ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
            {acta.bloqueada ? 'Firmada por el cliente' : 'Pendiente de firma del cliente'}
          </p>
        </div>
      </div>
      {acta.eliminada_en && (
        <p className="mt-4 text-sm rounded-lg px-3 py-2 bg-red-50 text-red-700 border border-red-200">
          <b>Acta eliminada</b> el {formatDate(acta.eliminada_en.slice(0, 10))}{acta.eliminada_por_email ? ` por ${acta.eliminada_por_email}` : ''}. Motivo: {acta.motivo_eliminacion}
        </p>
      )}
      <div className="grid grid-cols-3 gap-x-6 gap-y-3 py-5 border-b border-slate-200" data-corte>
        <D l="Cliente">{acta.cliente}</D>
        <D l="Conductor">{acta.conductor}</D>
        <D l="Ciudad">{vehiculo?.ciudad}</D>
        <D l="Kilometraje">{acta.kilometraje ? formatKM(acta.kilometraje) : null}</D>
        <D l="Combustible">{acta.nivel_combustible}</D>
        {acta.tipo === 'Recibido' && <D l="Cierra el acta entregado al cliente">{entrega ? `${numActa(entrega)} del ${formatDate(entrega.fecha)}` : null}</D>}
      </div>
      <div className="py-5">
        <p className="text-xs font-bold text-slate-500 uppercase mb-2" data-corte>Checklist del vehículo</p>
        <ChecklistVista checklist={acta.checklist} />
      </div>
      {acta.observaciones && <div className="pb-5" data-corte><p className="text-xs font-bold text-slate-500 uppercase mb-1">Observaciones del gestor</p><p className="text-sm">{acta.observaciones}</p></div>}
      {acta.bloqueada && <div className="pb-5" data-corte><p className="text-xs font-bold text-slate-500 uppercase mb-1">Confirmación del cliente</p><p className="text-sm"><b>{acta.nombre_cliente}</b>{acta.observaciones_cliente ? ` — ${acta.observaciones_cliente}` : ''}</p></div>}
      <div className="pt-5 border-t border-slate-200"><FotosActa acta={acta} url={url} documento firmas={firmas} /></div>
      <p className="text-[10px] text-slate-400 mt-8 pt-3 border-t border-slate-100" data-corte>
        Flota Rentandes · Centro de gestión de activos · {numActa(acta)} · Documento generado el {formatDate(new Date().toISOString().slice(0, 10))}
      </p>
    </div>
  )
}
const D = ({ l, children }: { l: string; children: React.ReactNode }) => <div><p className="text-[10px] font-bold uppercase text-slate-500">{l}</p><p className="text-sm font-semibold">{children || '—'}</p></div>
