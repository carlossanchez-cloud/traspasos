'use client'
import { useMemo, useState } from 'react'
import { Ban, Building2, CalendarDays, Check, ClipboardCheck, Download, Mail, MapPin, MessageCircle, Plus, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { Boton, estiloBoton } from '@/components/ui/boton'
import { Area, Campo, Entrada } from '@/components/ui/campo'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Aviso, Dato, Encabezado, Pildoras, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { usePdf } from '@/components/comun/pdf-oculto'
import { FotoVehiculo } from '@/components/vehiculos/foto-vehiculo'
import { DocumentoAsignacion } from '@/components/asignaciones/documento-asignacion'
import { diasRequeridos, formatDate, formatKM, isExpired } from '@/lib/dominio/format'
import { formatCOP } from '@/lib/dominio/inventario'
import { asignadoA, costoTercerizado, datosVehiculoAsignado, resumenAsignacion } from '@/lib/dominio/asignaciones'
import { flotaParaSolicitud } from '@/lib/dominio/matching'
import { gmailTextUrl, waTextUrl } from '@/lib/dominio/shareLink'
import { cn } from '@/lib/cn'
import { asignarTercerizadoAccion, asignarVehiculoAccion, cancelarSolicitudAccion } from '../acciones'

type Filtro = 'Pendiente' | 'Resuelta' | 'Cancelada'

export function AsignacionesVista({ solicitudes, vehiculos }: { solicitudes: any[]; vehiculos: any[] }) {
  const [filtro, setFiltro] = useState<Filtro>('Pendiente')
  const [abierta, setAbierta] = useState<any>(null)
  const grupos = useMemo(() => ({
    Pendiente: solicitudes.filter((s) => s.estado === 'Pendiente'),
    Resuelta: solicitudes.filter((s) => s.estado === 'Resuelta').sort((a, b) => (b.resuelta_at || '').localeCompare(a.resuelta_at || '')),
    Cancelada: solicitudes.filter((s) => s.estado === 'Cancelada').sort((a, b) => (b.cancelada_at || '').localeCompare(a.cancelada_at || '')),
  }), [solicitudes])
  const lista = grupos[filtro]

  return (
    <div className="max-w-4xl">
      <Encabezado titulo="Asignaciones" descripcion="Solicitudes de vehículo sustituto: las que esperan vehículo, las asignadas y las canceladas." />
      <div className="mb-4">
        <Pildoras<Filtro> valor={filtro} onCambio={setFiltro} opciones={[
          { valor: 'Pendiente', etiqueta: `Pendientes por asignar (${grupos.Pendiente.length})` },
          { valor: 'Resuelta', etiqueta: `Completadas (${grupos.Resuelta.length})` },
          { valor: 'Cancelada', etiqueta: `Canceladas (${grupos.Cancelada.length})` },
        ]} />
      </div>
      {lista.length === 0 ? (
        <Vacio icono={ClipboardCheck} titulo={{ Pendiente: 'No hay solicitudes pendientes', Resuelta: 'Todavía no hay solicitudes completadas', Cancelada: 'No hay solicitudes canceladas' }[filtro]} />
      ) : (
        <div className="flex flex-col gap-3">
          {lista.map((s) => <FilaSolicitud key={s.id} s={s} onAbrir={() => setAbierta(s)} />)}
        </div>
      )}
      <DetalleSolicitud s={abierta} vehiculos={vehiculos} onCerrar={() => setAbierta(null)} />
    </div>
  )
}

function FilaSolicitud({ s, onAbrir }: { s: any; onAbrir: () => void }) {
  const dias = diasRequeridos(s.fecha_inicio, s.fecha_fin)
  return (
    <Tarjeta className={cn('p-4 flex flex-col sm:flex-row sm:items-center gap-3', s.estado === 'Cancelada' && 'opacity-75 bg-fondo')}>
      <div className={cn('size-11 shrink-0 rounded-xl grid place-items-center',
        s.estado === 'Pendiente' ? 'bg-amber-100 text-amber-700' : s.estado === 'Resuelta' ? 'bg-menta-100 text-menta-800' : 'bg-petroleo-50 text-tinta-tenue')}>
        {s.estado === 'Cancelada' ? <Ban className="size-5" /> : s.estado === 'Resuelta' ? <Check className="size-5" /> : <CalendarDays className="size-5" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-bold text-tinta">{s.cliente_empresa}</p>
          <Etiqueta>{s.tipo_vehiculo}</Etiqueta>
          {s.observaciones && <Etiqueta tono="aviso">Con observaciones</Etiqueta>}
        </div>
        <p className="text-xs text-tinta-suave mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
          <span className="flex items-center gap-1"><MapPin className="size-3.5" />{s.ciudad}</span>
          <span>Sustituye a <b className="font-mono">{s.placa_contrato}</b></span>
          <span>Desde {formatDate(s.fecha_inicio)}{dias ? ` · ${dias} día${dias === 1 ? '' : 's'}` : ''}</span>
          <span className="flex items-center gap-1"><UserRound className="size-3.5" />{s.admin_flota}</span>
        </p>
        {s.estado === 'Resuelta' && (
          <p className={cn('text-xs font-bold mt-1', s.tercerizado ? 'text-indigo-700' : 'text-menta-800')}>
            ✓ {s.tercerizado ? asignadoA(s) : <>Asignado <span className="font-mono">{s.vehiculo_asignado_placa}</span></>}
            {s.resuelta_at ? ` · el ${formatDate(s.resuelta_at.slice(0, 10))}` : ''}
          </p>
        )}
        {s.estado === 'Cancelada' && (
          <p className="text-xs font-bold text-tinta-suave mt-1">✕ Cancelada{s.cancelada_at ? ` el ${formatDate(s.cancelada_at.slice(0, 10))}` : ''}{s.motivo_cancelacion ? ` · ${s.motivo_cancelacion}` : ''}</p>
        )}
      </div>
      <Boton variante={s.estado === 'Pendiente' ? 'primario' : 'secundario'} tamano="sm" onClick={onAbrir} className="shrink-0">
        {s.estado === 'Pendiente' ? 'Ver y asignar' : 'Ver'}
      </Boton>
    </Tarjeta>
  )
}

function DetalleSolicitud({ s, vehiculos, onCerrar }: { s: any; vehiculos: any[]; onCerrar: () => void }) {
  const [placa, setPlaca] = useState('')
  const [tercero, setTercero] = useState<{ proveedor: string; tarifa: string } | null>(null)
  const [motivo, setMotivo] = useState<string | null>(null)
  const { pendiente, correr } = useAccion()
  const [abiertaId, setAbiertaId] = useState<string | null>(null)
  if (s && s.id !== abiertaId) { setAbiertaId(s.id); setPlaca(''); setTercero(null); setMotivo(null) }

  const flota = useMemo(() => (s ? flotaParaSolicitud(vehiculos, s) : null), [s, vehiculos])
  if (!s) return <Modal abierto={false} onCerrar={onCerrar} titulo="">{null}</Modal>
  const dias = diasRequeridos(s.fecha_inicio, s.fecha_fin)
  const actual = vehiculos.find((v) => v.placa === s.vehiculo_asignado_placa) ?? null

  const asignar = async () => {
    const r = await correr(() => asignarVehiculoAccion(s.id, placa), `${placa} asignado a ${s.cliente_empresa}. Su acta de entrega quedó lista para llenar en Actas.`)
    if (r !== null) onCerrar()
  }
  const tercerizar = async () => {
    const t = Number(tercero!.tarifa)
    if (!tercero!.proveedor.trim() || !(t > 0)) { toast.error('Escribe el proveedor y la tarifa diaria.'); return }
    const r = await correr(() => asignarTercerizadoAccion(s.id, tercero!.proveedor, t), `Asignado por arrendamiento tercerizado a ${s.cliente_empresa}.`)
    if (r !== null) onCerrar()
  }
  const cancelar = async () => {
    if (!motivo?.trim()) { toast.error('Escribe el motivo de la cancelación.'); return }
    const r = await correr(() => cancelarSolicitudAccion(s.id, motivo), `Solicitud de ${s.cliente_empresa} cancelada.`)
    if (r !== null) onCerrar()
  }

  const Opcion = ({ v, otroTipo }: { v: any; otroTipo?: boolean }) => (
    <label className={cn('flex items-center gap-3 p-2.5 pr-3 border rounded-control cursor-pointer transition-colors',
      placa === v.placa ? 'border-menta-500 bg-menta-50 ring-2 ring-menta-500/20' : 'border-borde hover:border-borde-fuerte')}>
      <input type="radio" name="placa" className="accent-menta-600" checked={placa === v.placa} onChange={() => { setPlaca(v.placa); setTercero(null) }} />
      <FotoVehiculo v={v} soloRender className="w-16 h-10" />
      <span className="min-w-0 flex-1">
        <span className="block font-mono font-bold text-sm text-tinta">{v.placa}</span>
        <span className="block text-xs text-tinta-suave truncate">{v.modelo} · {formatKM(v.km_actual)}</span>
      </span>
      {otroTipo && <Etiqueta tono="aviso">{v.tipo_vehiculo}</Etiqueta>}
    </label>
  )

  const titulo = { Pendiente: 'Asignar sustituto', Resuelta: 'Solicitud completada', Cancelada: 'Solicitud cancelada' }[s.estado as Filtro]
  return (
    <Modal abierto onCerrar={onCerrar} ancho="lg" bloquear={pendiente} titulo={`${titulo} · ${s.cliente_empresa}`}
      pie={s.estado === 'Pendiente' && !tercero && motivo === null && (flota!.exactos.length > 0 || flota!.otroTipo.length > 0)
        ? <Boton onClick={asignar} disabled={!placa} cargando={pendiente}>Confirmar asignación{placa ? ` de ${placa}` : ''}</Boton> : undefined}>
      <div className="rounded-control border border-borde bg-fondo px-4 py-1">
        <Dato etiqueta="Cliente">{s.cliente_empresa}</Dato>
        <Dato etiqueta="Vehículo que entra a taller"><span className="font-mono">{s.placa_contrato}</span></Dato>
        <Dato etiqueta="Tipo requerido">{s.tipo_vehiculo}</Dato>
        <Dato etiqueta="Ciudad">{s.ciudad}</Dato>
        <Dato etiqueta="Administrador de flota">{s.admin_flota}</Dato>
        <Dato etiqueta="Fecha requerida">{formatDate(s.fecha_inicio)}</Dato>
        <Dato etiqueta="Devolución estimada">{s.fecha_fin ? formatDate(s.fecha_fin) : 'Sin fecha'}</Dato>
        <Dato etiqueta="Días requeridos">{dias ?? '—'}</Dato>
        {s.created_at && <Dato etiqueta="Solicitud enviada">{formatDate(s.created_at.slice(0, 10))}</Dato>}
      </div>
      <p className="text-xs font-semibold text-tinta-tenue mt-4 mb-1">Observaciones</p>
      <p className={cn('text-sm whitespace-pre-line rounded-control px-3 py-2 border', s.observaciones ? 'bg-amber-50 border-amber-200 text-tinta' : 'border-borde text-tinta-tenue')}>
        {s.observaciones || 'Sin observaciones.'}
      </p>

      {s.estado === 'Cancelada' && (
        <Aviso className="mt-5" tono="peligro"><b>Cancelada</b>{s.cancelada_at ? ` el ${formatDate(s.cancelada_at.slice(0, 10))}` : ''}. Motivo: {s.motivo_cancelacion || '—'}</Aviso>
      )}
      {s.estado === 'Resuelta' && <VehiculoAsignado s={s} v={datosVehiculoAsignado(s, actual)} />}

      {s.estado === 'Pendiente' && <>
        <p className="text-sm font-bold text-tinta mt-6 mb-2">Vehículos {s.tipo_vehiculo.toLowerCase()} disponibles en {s.ciudad}</p>
        {flota!.exactos.length > 0 ? (
          <div className="flex flex-col gap-2">{flota!.exactos.map((v: any) => <Opcion key={v.id} v={v} />)}</div>
        ) : (
          <Aviso tono="aviso">
            No hay vehículos de tipo <b>{s.tipo_vehiculo}</b> disponibles en {s.ciudad}.{' '}
            {flota!.total === 0 ? `No hay vehículos registrados en ${s.ciudad}.` : `En ${s.ciudad} hay ${flota!.total}: ${[
              flota!.otroTipo.length && `${flota!.otroTipo.length} disponible(s) de otro tipo`,
              ...Object.entries(flota!.ocupados).map(([e, n]) => `${n} ${e === 'Taller' ? 'en taller' : e.toLowerCase()}`),
            ].filter(Boolean).join(', ')}.`}
          </Aviso>
        )}
        {flota!.exactos.length === 0 && flota!.otroTipo.length > 0 && <>
          <p className="text-xs font-semibold text-tinta-tenue mt-4 mb-2">Disponibles en {s.ciudad} de otro tipo</p>
          <div className="flex flex-col gap-2">{flota!.otroTipo.map((v: any) => <Opcion key={v.id} v={v} otroTipo />)}</div>
        </>}

        {flota!.exactos.length === 0 && (!tercero ? (
          <button onClick={() => { setTercero({ proveedor: '', tarifa: '' }); setPlaca(''); setMotivo(null) }}
            className="mt-4 w-full flex items-center justify-center gap-2 text-sm font-bold px-4 py-3 rounded-control border-2 border-dashed border-indigo-300 text-indigo-700 hover:bg-indigo-50">
            <Plus className="size-4" /> Arrendamiento tercerizado
          </button>
        ) : (
          <div className="mt-4 rounded-tarjeta border border-indigo-200 bg-indigo-50/60 p-4">
            <p className="text-sm font-bold text-indigo-900 mb-3 flex items-center gap-2"><Building2 className="size-4" /> Arrendamiento tercerizado</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <Campo etiqueta="Proveedor" htmlFor="t-prov"><Entrada id="t-prov" value={tercero.proveedor} onChange={(e) => setTercero({ ...tercero, proveedor: e.target.value })} placeholder="Ej.: Localiza" /></Campo>
              <Campo etiqueta="Tarifa diaria (COP)" htmlFor="t-tar"><Entrada id="t-tar" type="number" min={0} step={1000} value={tercero.tarifa} onChange={(e) => setTercero({ ...tercero, tarifa: e.target.value })} placeholder="180000" /></Campo>
            </div>
            {costoTercerizado({ ...s, tarifa_diaria_tercerizado: tercero.tarifa }) && (
              <p className="text-xs text-indigo-900 mt-2">Costo estimado: <b>{formatCOP(costoTercerizado({ ...s, tarifa_diaria_tercerizado: tercero.tarifa }))}</b> ({dias} días × {formatCOP(tercero.tarifa)})</p>
            )}
            <div className="flex justify-end gap-2 mt-3">
              <Boton variante="secundario" tamano="sm" onClick={() => setTercero(null)} disabled={pendiente}>Cancelar</Boton>
              <Boton tamano="sm" className="bg-indigo-600 hover:bg-indigo-700" onClick={tercerizar} cargando={pendiente}>Confirmar asignación tercerizada</Boton>
            </div>
          </div>
        ))}

        <div className="mt-6 pt-4 border-t border-borde">
          {motivo === null ? (
            <button onClick={() => { setMotivo(''); setTercero(null) }} className="text-xs font-bold text-red-700 hover:underline">Cancelar solicitud</button>
          ) : (
            <div className="rounded-tarjeta border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-bold text-red-800">Cancelar solicitud</p>
              <p className="text-xs text-red-800 mb-3">No se asigna ningún vehículo. Queda en la pestaña Canceladas con el motivo.</p>
              <Area value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} placeholder="Ej.: el cliente ya no necesita el sustituto" aria-label="Motivo" />
              <div className="flex justify-end gap-2 mt-3">
                <Boton variante="secundario" tamano="sm" onClick={() => setMotivo(null)} disabled={pendiente}>Volver</Boton>
                <Boton variante="peligro" tamano="sm" onClick={cancelar} cargando={pendiente}>Confirmar cancelación</Boton>
              </div>
            </div>
          )}
        </div>
      </>}
    </Modal>
  )
}

function VehiculoAsignado({ s, v }: { s: any; v: any }) {
  const texto = resumenAsignacion(s, v)
  const { generando, generar, Oculto } = usePdf()
  const vence = (f?: string | null) => (f ? <span className={isExpired(f) ? 'text-red-600' : ''}>{formatDate(f)}{isExpired(f) ? ' (vencido)' : ''}</span> : '—')
  const asunto = `Asignación de sustituto ${s.tercerizado ? `tercerizado (${s.proveedor_tercerizado})` : s.vehiculo_asignado_placa} — ${s.cliente_empresa}`
  return (
    <div className="mt-5">
      {s.tercerizado ? (
        <div className="rounded-control border border-indigo-200 bg-indigo-50/60 px-4 py-1">
          <Dato etiqueta="Proveedor">{s.proveedor_tercerizado}</Dato>
          <Dato etiqueta="Tarifa diaria">{formatCOP(s.tarifa_diaria_tercerizado)}</Dato>
          <Dato etiqueta="Costo estimado">{formatCOP(costoTercerizado(s))}</Dato>
          <Dato etiqueta="Asignado el">{s.resuelta_at ? formatDate(s.resuelta_at.slice(0, 10)) : '—'}</Dato>
        </div>
      ) : <>
        <div className="flex items-center gap-4 rounded-control border border-menta-200 bg-menta-50 p-3 mb-2">
          {v && <FotoVehiculo v={{ ...v, placa: s.vehiculo_asignado_placa }} soloRender className="w-24 h-14" />}
          <div>
            <p className="font-mono text-lg font-bold text-petroleo-800">{s.vehiculo_asignado_placa}</p>
            <p className="text-xs text-tinta-suave">{v?.modelo} · asignado el {s.resuelta_at ? formatDate(s.resuelta_at.slice(0, 10)) : '—'}</p>
          </div>
        </div>
        {v && <div className="rounded-control border border-borde px-4 py-1">
          <Dato etiqueta="Tipo">{v.tipo_vehiculo || '—'}</Dato>
          <Dato etiqueta="Ciudad">{v.ciudad || '—'}</Dato>
          <Dato etiqueta="Kilometraje">{formatKM(v.km_actual)}</Dato>
          <Dato etiqueta="Combustible">{v.nivel_combustible || '—'}</Dato>
          <Dato etiqueta="SOAT vence">{vence(v.soat)}</Dato>
          <Dato etiqueta="Tecnomecánica vence">{vence(v.rtm)}</Dato>
          <Dato etiqueta="Seguro">{v.seguro_activo === false ? 'Sin seguro activo' : (v.aseguradora || 'Activo')}</Dato>
        </div>}
        {v && <p className="text-[11px] text-tinta-tenue mt-1">{v.alAsignar ? 'Así estaba el vehículo al asignarlo.' : 'Datos actuales del vehículo (la asignación es anterior a la copia al asignar).'}</p>}
      </>}
      <p className="text-xs font-semibold text-tinta-tenue mt-5 mb-2">Compartir con el gestor de flota</p>
      <div className="grid grid-cols-3 gap-2">
        <a href={waTextUrl(texto)} target="_blank" rel="noreferrer" className={estiloBoton({ variante: 'secundario', tamano: 'sm' })}><MessageCircle className="size-4 text-green-600" /> WhatsApp</a>
        <a href={gmailTextUrl(asunto, texto)} target="_blank" rel="noreferrer" className={estiloBoton({ variante: 'secundario', tamano: 'sm' })}><Mail className="size-4 text-red-600" /> Gmail</a>
        <Boton variante="secundario" tamano="sm" cargando={generando}
          onClick={() => generar(`Asignacion_${s.tercerizado ? s.proveedor_tercerizado : s.vehiculo_asignado_placa}_${s.cliente_empresa}_${(s.resuelta_at || '').slice(0, 10)}.pdf`)}>
          {!generando && <Download className="size-4" />} PDF
        </Boton>
      </div>
      <Oculto><DocumentoAsignacion s={s} v={v} /></Oculto>
    </div>
  )
}
