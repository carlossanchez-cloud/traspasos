import type { ReactNode } from 'react'
import { diasRequeridos, formatDate, formatKM, isExpired } from '@/lib/dominio/format'
import { formatCOP } from '@/lib/dominio/inventario'
import { costoTercerizado } from '@/lib/dominio/asignaciones'

// Soporte de una asignacion para el PDF (se dibuja fuera de pantalla y se captura).
export function DocumentoAsignacion({ s, v }: { s: any; v: any }) {
  const dias = diasRequeridos(s.fecha_inicio, s.fecha_fin)
  const vence = (f?: string | null) => (f ? `${formatDate(f)}${isExpired(f) ? ' (vencido)' : ''}` : null)
  return (
    <div style={{ width: 760 }} className="bg-white text-[#173836] px-10 py-9 font-sans">
      <div className="flex items-start justify-between gap-6 pb-5 border-b-2 border-menta-500" data-corte>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rentandes-logo.png" alt="rentandes" className="h-9 w-auto mb-4" />
          <p className="text-2xl font-extrabold leading-tight font-titulo">Asignación de vehículo sustituto</p>
          {s.tercerizado ? <>
            <p className="text-3xl font-extrabold tracking-wide mt-1">{s.proveedor_tercerizado}</p>
            <p className="text-sm text-slate-500 mt-0.5">Arrendamiento tercerizado</p>
          </> : <>
            <p className="text-3xl font-extrabold font-mono tracking-wide mt-1">{s.vehiculo_asignado_placa || '—'}</p>
            {v?.modelo && <p className="text-sm text-slate-500 mt-0.5">{v.modelo}</p>}
          </>}
        </div>
        <div className="text-right shrink-0">
          <p className="text-[11px] font-bold uppercase text-slate-500">Asignado el</p>
          <p className="text-base font-bold">{s.resuelta_at ? formatDate(s.resuelta_at.slice(0, 10)) : '—'}</p>
          <p className="text-[11px] font-bold uppercase text-slate-500 mt-2">Cliente</p>
          <p className="text-base font-bold">{s.cliente_empresa}</p>
        </div>
      </div>
      <Bloque titulo="Solicitud">
        <D l="Vehículo que entra a taller">{s.placa_contrato}</D>
        <D l="Tipo requerido">{s.tipo_vehiculo}</D>
        <D l="Ciudad">{s.ciudad}</D>
        <D l="Administrador de flota">{s.admin_flota}</D>
        <D l="Fecha requerida">{formatDate(s.fecha_inicio)}</D>
        <D l="Devolución estimada">{s.fecha_fin ? formatDate(s.fecha_fin) : null}</D>
        <D l="Días requeridos">{dias}</D>
        <D l="Solicitud enviada">{s.created_at ? formatDate(s.created_at.slice(0, 10)) : null}</D>
      </Bloque>
      <div className="py-5 border-b border-slate-200" data-corte>
        <p className="text-xs font-bold text-slate-500 uppercase mb-1">Observaciones</p>
        <p className="text-sm whitespace-pre-line">{s.observaciones || 'Sin observaciones.'}</p>
      </div>
      {s.tercerizado ? (
        <Bloque titulo="Arrendamiento tercerizado">
          <D l="Proveedor">{s.proveedor_tercerizado}</D>
          <D l="Tarifa diaria">{formatCOP(s.tarifa_diaria_tercerizado)}</D>
          <D l="Costo estimado">{costoTercerizado(s) ? `${formatCOP(costoTercerizado(s))} (${dias} días)` : null}</D>
        </Bloque>
      ) : (
        <Bloque titulo={v?.alAsignar === false ? 'Vehículo asignado (datos actuales)' : 'Vehículo asignado (al momento de asignarlo)'}>
          <D l="Placa">{s.vehiculo_asignado_placa}</D>
          <D l="Vehículo">{v?.modelo}</D>
          <D l="Tipo">{v?.tipo_vehiculo}</D>
          <D l="Ciudad">{v?.ciudad}</D>
          <D l="Kilometraje">{v ? formatKM(v.km_actual) : null}</D>
          <D l="Combustible">{v?.nivel_combustible}</D>
          <D l="SOAT vence">{vence(v?.soat)}</D>
          <D l="Tecnomecánica vence">{vence(v?.rtm)}</D>
          <D l="Seguro">{v ? (v.seguro_activo === false ? 'Sin seguro activo' : (v.aseguradora || 'Activo')) : null}</D>
        </Bloque>
      )}
      <p className="mt-5 text-xs rounded-lg px-3 py-2 bg-amber-50 text-amber-800 border border-amber-200" data-corte>
        Tener en cuenta pico y placa en la ciudad donde se recoja y entregue el vehículo antes de realizar alguna movilización.
      </p>
      <p className="text-[10px] text-slate-400 mt-8 pt-3 border-t border-slate-100" data-corte>
        Flota Rentandes · Centro de gestión de activos · Documento generado el {formatDate(new Date().toISOString().slice(0, 10))}
      </p>
    </div>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="py-5 border-b border-slate-200" data-corte>
      <p className="text-xs font-bold text-slate-500 uppercase mb-3">{titulo}</p>
      <div className="grid grid-cols-3 gap-x-6 gap-y-3">{children}</div>
    </div>
  )
}
function D({ l, children }: { l: string; children: ReactNode }) {
  return <div><p className="text-[10px] font-bold uppercase text-slate-500">{l}</p><p className="text-sm font-semibold">{children ?? '—'}</p></div>
}
