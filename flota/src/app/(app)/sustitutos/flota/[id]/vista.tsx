'use client'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, CalendarClock, Download, FileSignature, Fuel, Gauge, History, MapPin, ShieldCheck, Wrench } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Tarjeta, TituloTarjeta } from '@/components/ui/tarjeta'
import { Dato, Vacio } from '@/components/ui/varios'
import { usePdf } from '@/components/comun/pdf-oculto'
import { FotoVehiculo } from '@/components/vehiculos/foto-vehiculo'
import { daysDiff, formatDate, formatKM, isExpired, todayISO } from '@/lib/dominio/format'
import { MTO_ITEMS, itemPct, overallMtoPct } from '@/lib/dominio/maintenance'
import { numActa, tipoActa } from '@/lib/dominio/ciclosActas'
import { estadoUI } from '@/lib/estados'
import { cn } from '@/lib/cn'

export function FichaVista({ v, historial, actas, esAdmin, estadoActual }: { v: any; historial: any[]; actas: any[]; esAdmin: boolean; estadoActual?: ReactNode }) {
  const { generando, generar, Oculto } = usePdf()
  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between gap-3 mb-4">
        <Link href="/sustitutos" className="flex items-center gap-1.5 text-sm font-semibold text-tinta-suave hover:text-tinta"><ArrowLeft className="size-4" /> Volver a la flota</Link>
        <Boton variante="secundario" cargando={generando} onClick={() => generar(`Ficha_${v.placa}.pdf`)}>{!generando && <Download className="size-4" />} Descargar PDF</Boton>
      </div>
      <Contenido v={v} historial={historial} actas={actas} />
      {esAdmin && estadoActual}
      <Oculto><div style={{ width: 900 }} className="bg-fondo p-6"><Contenido v={v} historial={historial} actas={actas} pdf /></div></Oculto>
    </div>
  )
}

function Contenido({ v, historial, actas, pdf }: { v: any; historial: any[]; actas: any[]; pdf?: boolean }) {
  const ui = estadoUI(v.estado)
  const conCliente = v.estado !== 'Disponible' && v.estado !== 'Taller'
  const restan = daysDiff(todayISO(), v.fecha_fin || todayISO())
  const desgaste = overallMtoPct(v.mto_detalle, v.km_actual)
  return (
    <div className="flex flex-col gap-4">
      {/* Cabecera: foto, placa y estado */}
      <Tarjeta className="overflow-hidden" data-corte>
        <div className="grid md:grid-cols-[1.1fr_1fr]">
          <div className={cn('bg-gradient-to-br flex items-center justify-center p-6 min-h-52', ui.fondo)}>
            <FotoVehiculo v={v} className="w-full max-h-48 drop-shadow-lg" />
          </div>
          <div className="p-6 flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-3xl font-extrabold tracking-wider text-petroleo-800">{v.placa}</p>
                <p className="text-sm text-tinta-suave mt-1">{v.modelo}</p>
              </div>
              {pdf && /* eslint-disable-next-line @next/next/no-img-element */ <img src="/rentandes-logo.png" alt="rentandes" className="h-6" />}
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className={cn('text-xs font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-lg', ui.solido)}>{v.estado}</span>
              <Etiqueta>{v.tipo_vehiculo}</Etiqueta>
              <Etiqueta><MapPin className="size-3" />{v.ciudad}</Etiqueta>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-auto pt-5">
              <Mini icono={Gauge} etiqueta="Kilometraje" valor={formatKM(v.km_actual)} />
              <Mini icono={Fuel} etiqueta="Combustible" valor={v.nivel_combustible} />
              <Mini icono={Wrench} etiqueta="Desgaste" valor={`${desgaste}%`} alerta={desgaste >= 90} />
            </div>
          </div>
        </div>
      </Tarjeta>

      <div className="grid md:grid-cols-2 gap-4">
        <Tarjeta data-corte>
          <TituloTarjeta titulo={conCliente ? 'Asignación actual' : 'Ubicación'} />
          <div className="px-5 pb-4">
            {conCliente ? <>
              <Dato etiqueta="Cliente">{v.cliente || '—'}</Dato>
              <Dato etiqueta="Administrador de flota">{v.admin_flota || '—'}</Dato>
              <Dato etiqueta="Placa sustituida"><span className="font-mono">{v.placa_sustituida || '—'}</span></Dato>
              <Dato etiqueta="Desde">{formatDate(v.fecha_inicio)}</Dato>
              <Dato etiqueta="Hasta" aviso={restan < 0}>{formatDate(v.fecha_fin)}</Dato>
              <Dato etiqueta={restan < 0 ? 'Vencido hace' : 'Faltan'} aviso={restan < 0}>{Math.abs(restan)} d</Dato>
            </> : <>
              <Dato etiqueta="Ciudad">{v.ciudad}</Dato>
              <Dato etiqueta="Lugar">{v.nombre_ubicacion || '—'}</Dato>
              <Dato etiqueta={v.estado === 'Taller' ? 'Tiempo en taller' : 'Días disponible'}>{daysDiff(v.fecha_estado || todayISO())} d</Dato>
            </>}
          </div>
        </Tarjeta>
        <Tarjeta data-corte>
          <TituloTarjeta titulo="Documentos y seguro" />
          <div className="px-5 pb-4">
            <Dato etiqueta="SOAT vence" aviso={isExpired(v.soat)}>{formatDate(v.soat)}{isExpired(v.soat) && ' · vencido'}</Dato>
            <Dato etiqueta="Tecnomecánica vence" aviso={isExpired(v.rtm)}>{formatDate(v.rtm)}{isExpired(v.rtm) && ' · vencida'}</Dato>
            <Dato etiqueta="Seguro">{v.seguro_activo ? <span className="flex items-center gap-1 text-menta-800"><ShieldCheck className="size-4" />{v.aseguradora || 'Activo'}</span> : 'Sin seguro activo'}</Dato>
            <Dato etiqueta="Último mantenimiento">{formatKM(v.km_ultimo_mto)}</Dato>
          </div>
        </Tarjeta>
      </div>

      <Tarjeta data-corte>
        <TituloTarjeta titulo="Mantenimiento" detalle="Desgaste por ítem desde el último cambio." accion={<span className={cn('text-sm font-extrabold', desgaste >= 90 ? 'text-red-600' : desgaste >= 70 ? 'text-amber-600' : 'text-menta-700')}>{desgaste}%</span>} />
        <div className="px-5 pb-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MTO_ITEMS.map((it) => {
            const p = itemPct(it, v.mto_detalle, v.km_actual)
            return (
              <div key={it.key}>
                <div className="flex justify-between text-xs mb-1"><span className="font-semibold text-tinta">{it.label}</span><span className="font-bold text-tinta-suave">{p}%</span></div>
                <div className="h-2 rounded-full bg-petroleo-50"><div className={cn('h-2 rounded-full', p >= 90 ? 'bg-red-500' : p >= 70 ? 'bg-amber-500' : 'bg-menta-500')} style={{ width: `${p}%` }} /></div>
              </div>
            )
          })}
        </div>
        {v.observaciones && <p className="mx-5 mb-5 text-sm text-tinta-suave border-t border-borde pt-3"><b className="text-tinta">Observaciones:</b> {v.observaciones}</p>}
      </Tarjeta>

      <div className="grid md:grid-cols-2 gap-4">
        <Tarjeta data-corte>
          <TituloTarjeta titulo="Historial" detalle="Asignaciones y paso por taller." accion={<History className="size-4 text-tinta-tenue" />} />
          <div className="px-5 pb-5">
            {historial.length === 0 ? <p className="text-sm text-tinta-tenue">Sin movimientos registrados.</p> : (
              <ol className="relative border-l-2 border-borde ml-1.5 flex flex-col gap-4">
                {historial.slice(0, pdf ? 8 : 20).map((h) => (
                  <li key={h.id} className="pl-4 relative">
                    <span className={cn('absolute -left-[7px] top-1 size-3 rounded-full ring-2 ring-superficie', h.tipo === 'Taller' ? 'bg-red-500' : 'bg-blue-600')} />
                    <p className="text-sm font-semibold text-tinta">{h.tipo === 'Taller' ? 'Taller' : h.cliente || 'Asignado'}</p>
                    <p className="text-xs text-tinta-suave flex items-center gap-1"><CalendarClock className="size-3" />
                      {formatDate(h.fecha_inicio)} → {h.fecha_devolucion_real ? formatDate(h.fecha_devolucion_real) : <b className="text-menta-700">en curso</b>}
                      {h.km_inicio != null && h.km_fin != null && ` · ${formatKM(h.km_fin - h.km_inicio)}`}
                    </p>
                    {h.novedades_retorno && <p className="text-xs text-tinta-tenue mt-0.5">{h.novedades_retorno}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Tarjeta>
        <Tarjeta data-corte>
          <TituloTarjeta titulo="Actas del vehículo" accion={<FileSignature className="size-4 text-tinta-tenue" />} />
          <div className="px-5 pb-5">
            {actas.length === 0 ? <Vacio titulo="Sin actas todavía" /> : (
              <ul className="flex flex-col divide-y divide-borde">
                {actas.slice(0, pdf ? 8 : 20).map((a) => (
                  <li key={a.id}>
                    <Link href={`/sustitutos/actas?ver=${a.id}`} className="flex items-center gap-3 py-2.5 hover:bg-fondo -mx-2 px-2 rounded-lg">
                      <span className={cn('size-2 rounded-full', a.tipo === 'Entrega' ? 'bg-amber-500' : 'bg-violet-600')} />
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold text-tinta">{tipoActa(a)} <span className="text-tinta-tenue font-normal">{numActa(a)}</span></span>
                        <span className="block text-xs text-tinta-suave truncate">{formatDate(a.fecha)} · {a.cliente || 'Sin cliente'}</span>
                      </span>
                      <Etiqueta tono={a.bloqueada ? 'exito' : 'aviso'}>{a.bloqueada ? 'Firmada' : 'Sin firma'}</Etiqueta>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Tarjeta>
      </div>
    </div>
  )
}

function Mini({ icono: I, etiqueta, valor, alerta }: { icono: any; etiqueta: string; valor: ReactNode; alerta?: boolean }) {
  return (
    <div className="rounded-control bg-fondo border border-borde px-3 py-2">
      <p className="flex items-center gap-1 text-[11px] font-semibold text-tinta-tenue"><I className="size-3.5" />{etiqueta}</p>
      <p className={cn('text-sm font-bold mt-0.5', alerta ? 'text-red-600' : 'text-tinta')}>{valor}</p>
    </div>
  )
}
