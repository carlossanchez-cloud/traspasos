'use client'
import { useState } from 'react'
import { AlertTriangle, CalendarDays, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada, Selector } from '@/components/ui/campo'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Aviso, Encabezado } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { diasRequeridos, todayISO } from '@/lib/dominio/format'
import { crearSolicitudAccion } from '../acciones'

const TIPOS = ['Automóvil', 'Camioneta', 'Pickup']

export function FormularioSolicitud({ ciudades, puedeEnviar, esAdmin }: { ciudades: string[]; puedeEnviar: boolean; esAdmin: boolean }) {
  const vacio = { placa_contrato: '', tipo_vehiculo: 'Automóvil', ciudad: ciudades[0] ?? '', admin_flota: '', cliente_empresa: '', fecha_inicio: todayISO(), fecha_fin: '', observaciones: '' }
  const [f, setF] = useState(vacio)
  const { pendiente, correr } = useAccion()
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }))
  const dias = diasRequeridos(f.fecha_inicio, f.fecha_fin)

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (f.fecha_fin && f.fecha_fin < f.fecha_inicio) { toast.error('La devolución no puede ser antes de la fecha requerida.'); return }
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => fd.set(k, v))
    const r = await correr(() => crearSolicitudAccion(fd), esAdmin ? 'Solicitud enviada. Queda en Asignaciones.' : 'Solicitud enviada. El administrador la revisará pronto.')
    if (r !== null) setF(vacio)
  }

  return (
    <div className="max-w-3xl">
      <Encabezado titulo="Solicitar vehículo sustituto" descripcion="El administrador asigna un vehículo disponible según la ciudad y el tipo." />
      {!puedeEnviar ? (
        <Aviso>Tu usuario es de <b>solo lectura</b>: no puedes enviar solicitudes. Pide a un administrador que te cambie el rol.</Aviso>
      ) : (
        <Tarjeta className="p-5 sm:p-6">
          <form onSubmit={enviar} className="grid sm:grid-cols-2 gap-4">
            <Campo etiqueta="Placa de tu vehículo (entra a taller)" htmlFor="s-placa" obligatorio>
              <Entrada id="s-placa" required value={f.placa_contrato} onChange={set('placa_contrato')} className="uppercase font-mono" placeholder="ABC123" />
            </Campo>
            <Campo etiqueta="Tipo de vehículo requerido" htmlFor="s-tipo">
              <Selector id="s-tipo" value={f.tipo_vehiculo} onChange={set('tipo_vehiculo')}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</Selector>
            </Campo>
            <Campo etiqueta="Ciudad" htmlFor="s-ciudad" obligatorio>
              <Selector id="s-ciudad" value={f.ciudad} onChange={set('ciudad')}>{ciudades.map((c) => <option key={c}>{c}</option>)}</Selector>
            </Campo>
            <Campo etiqueta="Administrador de flota" htmlFor="s-admin" obligatorio>
              <Entrada id="s-admin" required value={f.admin_flota} onChange={set('admin_flota')} />
            </Campo>
            <Campo etiqueta="Cliente" htmlFor="s-cliente" obligatorio className="sm:col-span-2">
              <Entrada id="s-cliente" required value={f.cliente_empresa} onChange={set('cliente_empresa')} />
            </Campo>
            <Campo etiqueta="Fecha requerida" htmlFor="s-ini" obligatorio>
              <Entrada id="s-ini" type="date" required value={f.fecha_inicio} onChange={set('fecha_inicio')} />
            </Campo>
            <Campo etiqueta="Fecha estimada de devolución" htmlFor="s-fin" obligatorio>
              <Entrada id="s-fin" type="date" required min={f.fecha_inicio || undefined} value={f.fecha_fin} onChange={set('fecha_fin')} />
            </Campo>
            {dias && (
              <p className="sm:col-span-2 -mt-1 flex items-center gap-2 text-sm text-petroleo-800">
                <CalendarDays className="size-4 text-menta-700" /> <b>{dias} día{dias === 1 ? '' : 's'}</b> requerido{dias === 1 ? '' : 's'}
              </p>
            )}
            <Aviso tono="aviso" className="sm:col-span-2 flex gap-2">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              Tener en cuenta pico y placa en la ciudad donde se recoja y entregue el vehículo antes de realizar alguna movilización.
            </Aviso>
            <Campo etiqueta="Observaciones" htmlFor="s-obs" className="sm:col-span-2">
              <Area id="s-obs" value={f.observaciones} onChange={set('observaciones')} rows={3} placeholder="Dirección de entrega, contacto del conductor, horario…" />
            </Campo>
            <div className="sm:col-span-2 flex justify-end">
              <Boton type="submit" cargando={pendiente}><Send className="size-4" /> Enviar solicitud</Boton>
            </div>
          </form>
        </Tarjeta>
      )}
    </div>
  )
}
