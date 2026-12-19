'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Modal } from '@/components/ui/modal'
import { Boton } from '@/components/ui/boton'
import { Area, Campo } from '@/components/ui/campo'
import { Aviso } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { formatDate, formatKM } from '@/lib/dominio/format'
import { numActa } from '@/lib/dominio/ciclosActas'
import { cicloPorRevisar, novedadesActa, novedadesNuevas } from '@/lib/dominio/recepcion'
import { cn } from '@/lib/cn'
import { revisarRecepcionAccion } from '@/app/(app)/sustitutos/acciones'

// El administrador compara el acta de entrega con la de recibido y decide: Disponible o Taller.
export function RevisarRecepcion({ vehiculo, actas, onCerrar }: { vehiculo: { placa: string } | null; actas: any[]; onCerrar: () => void }) {
  const [nota, setNota] = useState('')
  const [destino, setDestino] = useState<'Disponible' | 'Taller' | null>(null)
  const { pendiente, correr } = useAccion()
  useEffect(() => { setNota('') }, [vehiculo])
  const ciclo = vehiculo ? cicloPorRevisar(vehiculo.placa, actas) : null
  const nuevas = ciclo ? novedadesNuevas(ciclo.entrega, ciclo.recibido) : []

  const decidir = async (d: 'Disponible' | 'Taller') => {
    if (d === 'Taller' && !nota.trim()) { toast.error('Describe la novedad por la que pasa a taller.'); return }
    setDestino(d)
    const r = await correr(() => revisarRecepcionAccion(vehiculo!.placa, d, nota), d === 'Disponible' ? `${vehiculo!.placa} quedó Disponible.` : `${vehiculo!.placa} pasó a Taller.`)
    setDestino(null)
    if (r !== null) onCerrar()
  }

  const fila = (etq: string, a: React.ReactNode, b: React.ReactNode, distinto?: boolean) => (
    <tr className="border-b border-borde last:border-0">
      <td className="py-2 pr-3 text-xs font-semibold text-tinta-tenue">{etq}</td>
      <td className="py-2 pr-3 text-sm font-semibold text-tinta">{a ?? '—'}</td>
      <td className={cn('py-2 text-sm font-semibold', distinto ? 'text-amber-700' : 'text-tinta')}>{b ?? '—'}</td>
    </tr>
  )

  return (
    <Modal abierto={!!vehiculo} onCerrar={onCerrar} ancho="lg" bloquear={pendiente} titulo={`Revisar recepción · ${vehiculo?.placa ?? ''}`}
      descripcion="Compara cómo se entregó y cómo volvió el vehículo antes de decidir."
      pie={<>
        <Boton variante="peligroSuave" onClick={() => decidir('Taller')} cargando={destino === 'Taller'} disabled={pendiente}>Hay novedad: pasa a taller</Boton>
        <Boton onClick={() => decidir('Disponible')} cargando={destino === 'Disponible'} disabled={pendiente}>Aceptar: queda Disponible</Boton>
      </>}>
      {!ciclo ? (
        <Aviso tono="aviso">No se encontró el acta de recibido de {vehiculo?.placa}. Revísala en <Link href="/sustitutos/actas" className="font-bold underline">Actas</Link>.</Aviso>
      ) : <>
        <table className="w-full">
          <thead>
            <tr className="text-left text-[11px] font-bold uppercase text-tinta-tenue border-b border-borde-fuerte">
              <th className="pb-2" /><th className="pb-2 pr-3">Entrega {numActa(ciclo.entrega)}</th><th className="pb-2">Recibido {numActa(ciclo.recibido)}</th>
            </tr>
          </thead>
          <tbody>
            {fila('Fecha', formatDate(ciclo.entrega.fecha), formatDate(ciclo.recibido.fecha))}
            {fila('Cliente', ciclo.entrega.cliente, ciclo.recibido.cliente)}
            {fila('Kilometraje', ciclo.entrega.kilometraje ? formatKM(ciclo.entrega.kilometraje) : null, ciclo.recibido.kilometraje ? formatKM(ciclo.recibido.kilometraje) : null)}
            {fila('Combustible', ciclo.entrega.nivel_combustible, ciclo.recibido.nivel_combustible, ciclo.entrega.nivel_combustible !== ciclo.recibido.nivel_combustible)}
            {fila('Novedades', novedadesActa(ciclo.entrega.checklist).length, novedadesActa(ciclo.recibido.checklist).length, nuevas.length > 0)}
          </tbody>
        </table>
        {ciclo.entrega.kilometraje && ciclo.recibido.kilometraje && (
          <p className="text-xs text-tinta-suave mt-1">Recorrió {formatKM(ciclo.recibido.kilometraje - ciclo.entrega.kilometraje)} con el cliente.</p>
        )}
        <Aviso tono={nuevas.length ? 'aviso' : 'exito'} className="mt-4">
          {nuevas.length === 0 ? <><b>Sin novedades nuevas:</b> el recibido no tiene nada que no estuviera ya en la entrega.</> : <>
            <p className="font-bold mb-1">Novedades nuevas en el recibido ({nuevas.length})</p>
            <ul className="list-disc pl-5">{nuevas.map((n) => <li key={`${n.item}|${n.parte}`}>{n.item} › {n.parte}: <b>{n.estado}</b>{n.obs ? ` — ${n.obs}` : ''}</li>)}</ul>
          </>}
          {(ciclo.recibido.observaciones || ciclo.recibido.observaciones_cliente) && (
            <p className="text-xs mt-2">{ciclo.recibido.observaciones && <>Gestor: {ciclo.recibido.observaciones} </>}{ciclo.recibido.observaciones_cliente && <>· Cliente: {ciclo.recibido.observaciones_cliente}</>}</p>
          )}
        </Aviso>
      </>}
      <Campo etiqueta="Nota de la revisión (obligatoria si pasa a taller)" htmlFor="rr-nota" className="mt-5">
        <Area id="rr-nota" value={nota} onChange={(e) => setNota(e.target.value)} rows={2} placeholder="Ej.: golpe en el capó, requiere latonería" />
      </Campo>
    </Modal>
  )
}
