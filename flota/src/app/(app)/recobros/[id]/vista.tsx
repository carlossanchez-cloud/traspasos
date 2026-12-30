'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Download, History, Pencil } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Area, Campo } from '@/components/ui/campo'
import { Modal } from '@/components/ui/modal'
import { Tarjeta, TituloTarjeta } from '@/components/ui/tarjeta'
import { Aviso } from '@/components/ui/varios'
import { usePdf } from '@/components/comun/pdf-oculto'
import { useAccion } from '@/components/comun/usar-accion'
import { FormRecobro, type Sugerencias } from '@/components/recobros/formulario'
import { EstadoRecobro } from '@/components/recobros/estado'
import { cambiosRecobro, numRecobro, totalRecobro, type DatosRecobro } from '@/lib/dominio/recobros'
import { formatCOP } from '@/lib/dominio/inventario'
import { formatDate } from '@/lib/dominio/format'
import { cn } from '@/lib/cn'
import { corregirRecobroAccion } from '../acciones'

const fechaHora = (t: string) => new Date(t).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
const esNumero = (campo: string) => campo === 'Total'
const mostrar = (campo: string, v: string) => (esNumero(campo) && v !== '—' ? formatCOP(Number(v)) : v)

export function DetalleRecobro({ recobro, versiones, verVersion, puedeEditar, sugerencias }: {
  recobro: any; versiones: any[]; verVersion: number | null; puedeEditar: boolean; sugerencias: Sugerencias
}) {
  const router = useRouter()
  const { pendiente, correr } = useAccion()
  const { generando, generar, oculto } = usePdf()
  const [corrigiendo, setCorrigiendo] = useState(false)
  const [nota, setNota] = useState('')
  const actual = versiones[versiones.length - 1]
  const vista = versiones.find((v) => v.version === verVersion) ?? actual
  const esVieja = vista.version !== actual.version
  const d = vista.datos as DatosRecobro
  const num = numRecobro(recobro)

  const guardar = async (datos: DatosRecobro) => {
    const v = await correr(() => corregirRecobroAccion(recobro.id, recobro.version_actual, datos, nota), (x) => `Guardada la versión ${x}.`)
    if (v) { setCorrigiendo(false); setNota(''); router.replace(`/recobros/${recobro.id}`) }
  }

  return (
    <div className="max-w-6xl">
      <Link href="/recobros" className="inline-flex items-center gap-1 text-sm font-semibold text-tinta-suave hover:text-tinta mb-3"><ArrowLeft className="size-4" /> Recobros</Link>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-extrabold text-petroleo-900 font-mono">{num}</h1>
            <EstadoRecobro estado={d.estado} />
            <span className="text-xs font-bold text-tinta-tenue">versión {vista.version} de {actual.version}</span>
          </div>
          <p className="text-sm text-tinta-suave mt-1">{d.tipo} · {d.cliente}{d.placa ? ` · ${d.placa}` : ''}</p>
        </div>
        <div className="flex gap-2">
          <Boton variante="secundario" cargando={generando} onClick={() => generar(`${num}_v${vista.version}.pdf`)}>{!generando && <Download className="size-4" />} PDF</Boton>
          {puedeEditar && !esVieja && <Boton onClick={() => setCorrigiendo(true)}><Pencil className="size-4" /> Corregir</Boton>}
        </div>
      </div>
      {esVieja && (
        <Aviso tono="aviso" className="mb-4">
          Estás viendo la versión {vista.version}, que ya fue corregida. <Link href={`/recobros/${recobro.id}`} className="font-bold underline">Ver la versión actual ({actual.version})</Link>
        </Aviso>
      )}
      <div className="grid lg:grid-cols-[1fr_340px] gap-4 items-start">
        <Tarjeta className="p-5"><Documento d={d} num={num} version={vista.version} /></Tarjeta>
        <Tarjeta>
          <TituloTarjeta titulo="Historial de versiones" detalle="Cada corrección guarda una copia; ninguna se pierde." />
          <ol className="px-5 pb-5 flex flex-col">
            {[...versiones].reverse().map((v, i, arr) => {
              const previa = arr[i + 1]
              const cambios = previa ? cambiosRecobro(previa.datos, v.datos) : []
              const activa = v.version === vista.version
              return (
                <li key={v.id} className="relative pl-6 pb-4 last:pb-0">
                  <span className={cn('absolute left-0 top-1.5 size-3 rounded-full border-2', activa ? 'bg-menta-500 border-menta-500' : 'bg-superficie border-borde-fuerte')} />
                  {i < arr.length - 1 && <span className="absolute left-[5px] top-5 bottom-0 w-0.5 bg-borde" />}
                  <Link href={v.version === actual.version ? `/recobros/${recobro.id}` : `/recobros/${recobro.id}?v=${v.version}`} scroll={false}
                    className={cn('block rounded-lg -mx-2 px-2 py-1', activa ? 'bg-menta-50' : 'hover:bg-fondo')}>
                    <p className="text-sm font-bold">Versión {v.version}{v.version === actual.version && <span className="ml-1.5 text-[10px] font-bold uppercase text-menta-700">actual</span>}</p>
                    <p className="text-xs text-tinta-suave">{v.nota}</p>
                    <p className="text-[11px] text-tinta-tenue">{fechaHora(v.created_at)}{v.creado_por_email ? ` · ${v.creado_por_email}` : ''}</p>
                  </Link>
                  {cambios.length > 0 && (
                    <ul className="mt-1.5 flex flex-col gap-1 text-[11px]">
                      {cambios.map((c, j) => (
                        <li key={j} className="leading-snug"><span className="font-semibold text-tinta-suave">{c.campo}:</span>{' '}
                          {c.antes !== '—' && <span className="line-through text-red-600/80">{mostrar(c.campo, c.antes)}</span>}{c.antes !== '—' && c.despues !== '—' && ' → '}
                          {c.despues !== '—' && <span className="text-menta-700 font-semibold">{mostrar(c.campo, c.despues)}</span>}</li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ol>
          <p className="px-5 pb-4 text-[11px] text-tinta-tenue flex items-center gap-1"><History className="size-3.5" /> Toca una versión para verla.</p>
        </Tarjeta>
      </div>

      <Modal abierto={corrigiendo} onCerrar={() => setCorrigiendo(false)} bloquear={pendiente} ancho="xl" titulo={`Corregir ${num}`}
        descripcion={`Se guardará como versión ${actual.version + 1}. La versión ${actual.version} queda intacta en el historial.`}>
        <FormRecobro inicial={actual.datos} sugerencias={sugerencias} onGuardar={guardar} onCancelar={() => setCorrigiendo(false)} pendiente={pendiente}
          textoGuardar={`Guardar versión ${actual.version + 1}`}
          extra={<Campo etiqueta="¿Qué corregiste?" obligatorio htmlFor="r-nota" ayuda="Queda en el historial, para que otros entiendan el cambio.">
            <Area id="r-nota" rows={2} required value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: El cliente aceptó pagar solo uno de los dos rayones." />
          </Campo>} />
      </Modal>
      {oculto(<div style={{ width: 800 }} className="bg-white p-10"><Documento d={d} num={num} version={vista.version} pdf /></div>)}
    </div>
  )
}

function Documento({ d, num, version, pdf }: { d: DatosRecobro; num: string; version: number; pdf?: boolean }) {
  const total = totalRecobro(d.items)
  return (
    <div className="flex flex-col gap-5">
      {pdf && (
        <div className="flex items-end justify-between border-b-2 border-petroleo-800 pb-3">
          <div><p className="text-xl font-extrabold text-petroleo-900">Informe de recobro</p><p className="text-sm text-tinta-suave">Rentandes</p></div>
          <div className="text-right"><p className="font-mono font-extrabold text-lg">{num}</p><p className="text-xs text-tinta-tenue">Versión {version} · {d.estado}</p></div>
        </div>
      )}
      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
        {([['Cliente', d.cliente], ['NIT', d.nit], ['Fecha', formatDate(d.fecha)], ['Placa', d.placa], ['Contrato', d.contrato], ['Tipo', d.tipo], ['Responsable', d.responsable]] as const).map(([k, v]) => (
          <div key={k}><dt className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">{k}</dt><dd className={cn('font-semibold', k === 'Placa' && 'font-mono')}>{v || '—'}</dd></div>
        ))}
        {d.origen?.texto && <div className="col-span-2"><dt className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">Origen</dt><dd className="font-semibold">{d.origen.texto}</dd></div>}
      </dl>
      <table className="w-full text-sm">
        <thead className="text-left text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">
          <tr className="border-b border-borde-fuerte"><th className="py-2">Concepto</th><th className="text-right">Cantidad</th><th className="text-right">Valor unitario</th><th className="text-right">Subtotal</th></tr>
        </thead>
        <tbody>
          {d.items.map((i, k) => (
            <tr key={k} className="border-b border-borde"><td className="py-2">{i.concepto}</td><td className="text-right tabular-nums">{i.cantidad}</td>
              <td className="text-right tabular-nums">{formatCOP(i.valor_unitario)}</td><td className="text-right tabular-nums font-semibold">{formatCOP(i.cantidad * i.valor_unitario)}</td></tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={3} className="pt-3 text-right font-bold">Total a cobrar</td><td className="pt-3 text-right text-lg font-extrabold text-petroleo-800 tabular-nums">{formatCOP(total)}</td></tr></tfoot>
      </table>
      {d.observaciones && <div><p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-1">Observaciones</p><p className="text-sm whitespace-pre-line">{d.observaciones}</p></div>}
    </div>
  )
}
