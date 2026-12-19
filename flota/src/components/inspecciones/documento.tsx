/* eslint-disable @next/next/no-img-element */
import { CheckCircle2, MinusCircle, AlertTriangle } from 'lucide-react'
import { GRUPOS_INSPECCION, numInspeccion, resumenInspeccion, tipoInspeccion } from '@/lib/dominio/inspecciones'
import { formatDate } from '@/lib/dominio/format'
import { cn } from '@/lib/cn'

const ICONO = { Bien: CheckCircle2, Novedad: AlertTriangle, 'No aplica': MinusCircle } as const
const COLOR = { Bien: 'text-menta-600', Novedad: 'text-amber-600', 'No aplica': 'text-tinta-tenue' } as const

// Todo el contenido de una inspección. `url` convierte la clave guardada en URL (con sesión o la pública).
export function DocumentoInspeccion({ i, url, pdf, ocultarFirmaCliente }: { i: any; url: (c: string) => string; pdf?: boolean; ocultarFirmaCliente?: boolean }) {
  const { novedades } = resumenInspeccion(i.checklist)
  const datos: [string, any][] = [
    ['Cliente', i.cliente], ['Contrato', i.contrato], ['Fecha', formatDate(i.fecha)], ['Categoría', i.categoria],
    ['Ciudad', i.ciudad], ['Dirección', i.direccion], ['Km / horas', i.km_horas != null ? new Intl.NumberFormat('es-CO').format(i.km_horas) : null], ['Combustible', i.nivel_combustible],
  ]
  return (
    <div className="flex flex-col gap-5">
      {pdf && (
        <div className="flex items-end justify-between border-b-2 border-petroleo-800 pb-3">
          <div><img src="/rentandes-logo.png" alt="rentandes" className="h-6 mb-2" /><p className="text-xl font-extrabold text-petroleo-900">Inspección de activo nuevo</p></div>
          <div className="text-right"><p className="font-mono font-extrabold text-lg">{numInspeccion(i)}</p><p className="text-xs text-tinta-tenue">{tipoInspeccion(i.tipo)}</p></div>
        </div>
      )}
      <div>
        <p className="font-mono text-2xl font-extrabold text-petroleo-800 tracking-wide">{i.activo}</p>
        {i.descripcion_activo && <p className="text-sm text-tinta-suave">{i.descripcion_activo}</p>}
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-3 text-sm">
        {datos.map(([k, v]) => <div key={k}><dt className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">{k}</dt><dd className="font-semibold break-words">{v || '—'}</dd></div>)}
      </dl>
      <div>
        <p className="text-sm font-bold text-tinta mb-2">Checklist {novedades.length ? <span className="text-amber-700">· {novedades.length} novedad(es)</span> : <span className="text-menta-700">· sin novedades</span>}</p>
        <div className="grid sm:grid-cols-3 gap-4">
          {GRUPOS_INSPECCION.map((g) => (
            <div key={g.titulo}>
              <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-1.5">{g.titulo}</p>
              <ul className="flex flex-col gap-1.5">
                {g.items.map((it) => {
                  const e = i.checklist?.[it.key]?.estado as keyof typeof ICONO | undefined
                  const I = e ? ICONO[e] : MinusCircle
                  return (
                    <li key={it.key} className="text-sm flex gap-2">
                      <I className={cn('size-4 shrink-0 mt-0.5', e ? COLOR[e] : 'text-tinta-tenue')} />
                      <span><span className={cn(e === 'No aplica' && 'text-tinta-tenue')}>{it.label}</span>
                        {i.checklist?.[it.key]?.obs && <span className="block text-xs text-amber-800">{i.checklist[it.key].obs}</span>}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
      {i.observaciones && <div><p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-1">Observaciones</p><p className="text-sm whitespace-pre-line">{i.observaciones}</p></div>}
      {i.fotos?.length > 0 && (
        <div>
          <p className="text-sm font-bold text-tinta mb-2">Fotos ({i.fotos.length})</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {i.fotos.map((c: string, k: number) => (
              pdf ? <img key={c} src={url(c)} alt={`Foto ${k + 1}`} className="w-full aspect-[4/3] object-cover rounded-lg border border-borde" />
                : <a key={c} href={url(c)} target="_blank" rel="noreferrer"><img src={url(c)} alt={`Foto ${k + 1}`} loading="lazy" className="w-full aspect-[4/3] object-cover rounded-lg border border-borde hover:opacity-90" /></a>
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Firma titulo="Inspeccionó (Rentandes)" src={i.firma_url ? url(i.firma_url) : null} pie={i.creada_por_email ?? 'Rentandes'} />
        <Firma titulo="Cliente" src={!ocultarFirmaCliente && i.firma_cliente_url ? url(i.firma_cliente_url) : null}
          pie={!ocultarFirmaCliente && i.nombre_cliente ? `${i.nombre_cliente}${i.firmada_en ? ` · ${new Date(i.firmada_en).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}` : 'Pendiente de firma'} />
      </div>
      {!ocultarFirmaCliente && i.observaciones_cliente && <div><p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-1">Observaciones del cliente</p><p className="text-sm whitespace-pre-line">{i.observaciones_cliente}</p></div>}
    </div>
  )
}

function Firma({ titulo, src, pie }: { titulo: string; src: string | null; pie?: string | null }) {
  return (
    <div className="rounded-control border border-borde p-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">{titulo}</p>
      <div className="h-24 grid place-items-center">{src ? <img src={src} alt={`Firma ${titulo}`} className="max-h-24 object-contain" /> : <span className="text-xs text-tinta-tenue">Sin firma</span>}</div>
      <p className="text-xs text-tinta-suave border-t border-borde pt-1.5 truncate">{pie || '—'}</p>
    </div>
  )
}
