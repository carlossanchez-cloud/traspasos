import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../lib/AuthProvider'
import { Check, PaperPlaneTilt, Warning } from '@phosphor-icons/react'
import { todayISO, diasRequeridos, formatDate } from '../lib/format'
import { useToast } from '../lib/useToast'
import { avisarPendientes } from '../lib/usePendientes'
import Toast from '../components/Toast'
import { ButtonSpinner } from '../components/Spinner'
import VehicleTypeIcon from '../components/VehicleTypeIcon'
import { Encabezado, Campo, Seccion } from '../components/ui'

const EMPTY = { placa_contrato: '', tipo_vehiculo: 'Automóvil', ciudad: '', admin_flota: '', cliente_empresa: '', fecha_inicio: todayISO(), fecha_fin: '', observaciones: '' }

export default function Solicitudes() {
  const { isAdmin, puedeEditar } = useAuth()
  const { toast, notify, clear } = useToast()
  const [ciudades, setCiudades] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    supabase.from('ciudades').select('nombre').order('nombre').then(({ data }) => {
      setCiudades((data || []).map((r) => r.nombre))
      setForm((f) => ({ ...f, ciudad: data?.[0]?.nombre || '' }))
    })
  }, [])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const enviar = async () => {
    if (!form.placa_contrato || !form.ciudad || !form.admin_flota || !form.cliente_empresa) {
      notify('Completa placa, ciudad, administrador y cliente.', 'error'); return
    }
    if (!form.fecha_inicio || !form.fecha_fin) {
      notify('La fecha requerida y la fecha estimada de devolución son obligatorias.', 'error'); return
    }
    if (form.fecha_fin < form.fecha_inicio) {
      notify('La fecha estimada de devolución no puede ser antes de la fecha requerida.', 'error'); return
    }
    setSending(true)
    const { error } = await supabase.from('solicitudes').insert({ ...form, placa_contrato: form.placa_contrato.toUpperCase() })
    setSending(false)
    if (error) { notify('Error enviando solicitud: ' + error.message, 'error'); return }
    notify(isAdmin ? 'Solicitud enviada. Queda en Asignaciones.' : 'Solicitud enviada. El administrador la revisará pronto.', 'success')
    setForm({ ...EMPTY, ciudad: ciudades[0] || '' })
    avisarPendientes()
  }

  const dias = diasRequeridos(form.fecha_inicio, form.fecha_fin)

  return (
    <div className="max-w-6xl mx-auto">
      <Encabezado icono="solicitar" titulo="Solicitar vehículo sustituto" descripcion="El administrador asigna un vehículo disponible según ciudad y tipo." />

      {!puedeEditar && (
        <p className="panel max-w-3xl px-5 py-4 text-sm text-slate-600">
          Tu usuario es de <strong className="text-petroleo-800">solo lectura</strong>: no puedes enviar solicitudes. Pide a un administrador que te cambie el rol.
        </p>
      )}
      {puedeEditar && (
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_17rem] items-start">
        <form className="panel overflow-hidden" onSubmit={(e) => { e.preventDefault(); enviar() }} noValidate>
          <Seccion titulo="Cliente" descripcion="Quién pide el sustituto y qué vehículo suyo entra a taller.">
            <div className="grid sm:grid-cols-2 gap-4">
              <Campo etiqueta="Cliente" obligatorio><input value={form.cliente_empresa} onChange={set('cliente_empresa')} className="campo" autoComplete="organization" /></Campo>
              <Campo etiqueta="Administrador de flota" obligatorio><input value={form.admin_flota} onChange={set('admin_flota')} className="campo" autoComplete="name" /></Campo>
              <Campo etiqueta="Placa de tu vehículo (entra a taller)" obligatorio>
                <input value={form.placa_contrato} onChange={set('placa_contrato')} className="campo uppercase placeholder:normal-case tracking-wide" placeholder="Ej.: ABC123" maxLength={8} autoComplete="off" />
              </Campo>
            </div>
          </Seccion>

          <Seccion titulo="Vehículo sustituto" descripcion="El tipo y la ciudad donde se necesita.">
            <fieldset>
              <legend className="etiqueta">Tipo de vehículo requerido</legend>
              <div className="grid grid-cols-3 gap-2.5">
                {TIPOS.map((t) => {
                  const activo = form.tipo_vehiculo === t
                  return (
                    <label key={t} className={`relative cursor-pointer rounded-xl border px-2 pt-2 pb-2.5 text-center transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-menta-500/25 ${activo ? 'border-petroleo-500 bg-petroleo-50/60 ring-1 ring-petroleo-500' : 'border-slate-300 bg-white hover:border-slate-400'}`}>
                      <input type="radio" name="tipo_vehiculo" value={t} checked={activo} onChange={set('tipo_vehiculo')} className="sr-only" />
                      <VehicleTypeIcon tipo={t} className="w-full h-12 sm:h-14" />
                      <span className={`block mt-1 text-[13px] font-semibold ${activo ? 'text-petroleo-800' : 'text-slate-600'}`}>{t}</span>
                      {activo && <Check weight="bold" className="absolute top-2 right-2 w-4 h-4 text-petroleo-700" aria-hidden="true" />}
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <Campo etiqueta="Ciudad" obligatorio className="mt-4 sm:max-w-[calc(50%-0.5rem)]">
              <select value={form.ciudad} onChange={set('ciudad')} className="campo">
                {ciudades.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Campo>
          </Seccion>

          <Seccion titulo="Fechas" descripcion="Desde cuándo se necesita y hasta cuándo, más o menos.">
            <div className="grid sm:grid-cols-2 gap-4">
              <Campo etiqueta="Fecha requerida" obligatorio><input type="date" required value={form.fecha_inicio} onChange={set('fecha_inicio')} className="campo" /></Campo>
              <Campo etiqueta="Fecha estimada de devolución" obligatorio><input type="date" required min={form.fecha_inicio || undefined} value={form.fecha_fin} onChange={set('fecha_fin')} className="campo" /></Campo>
            </div>
            {dias && (
              <p className="mt-3 text-[13px] text-slate-600" aria-live="polite">
                Por <strong className="font-bold text-petroleo-800 tabular-nums">{dias} {dias === 1 ? 'día' : 'días'}</strong>, del {formatDate(form.fecha_inicio)} al {formatDate(form.fecha_fin)}.
              </p>
            )}
            <p className="mt-4 flex items-start gap-2.5 rounded-lg px-3.5 py-3 bg-amber-50 text-[13px] leading-relaxed text-amber-900 border border-amber-200/80">
              <Warning weight="fill" className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
              Tener en cuenta pico y placa en la ciudad donde se recoja y entregue el vehículo antes de realizar alguna movilización.
            </p>
          </Seccion>

          <Seccion titulo="Observaciones" descripcion="Opcional: lo que el administrador deba saber para la entrega.">
            <textarea aria-label="Observaciones" value={form.observaciones} onChange={set('observaciones')} rows={3} className="campo" />
          </Seccion>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-7 bg-slate-50/70 border-t border-slate-100">
            <p className="text-xs text-slate-500"><span className="text-menta-700 font-bold">*</span> Obligatorio</p>
            <button type="submit" disabled={sending} className="btn-primario">
              {sending ? <ButtonSpinner /> : <PaperPlaneTilt weight="bold" className="w-4 h-4" aria-hidden="true" />}
              {sending ? 'Enviando...' : 'Enviar solicitud'}
            </button>
          </div>
        </form>

        <aside className="panel p-5 xl:sticky xl:top-8" aria-labelledby="despues">
          <h2 id="despues" className="text-[15px] font-bold text-petroleo-800">Qué pasa después</h2>
          <ol className="mt-4 space-y-4">
            {PASOS.map((t, i) => (
              <li key={t} className="flex gap-3 text-[13px] leading-relaxed text-slate-600">
                <span className="grid place-items-center shrink-0 w-6 h-6 rounded-full bg-petroleo-50 text-petroleo-700 text-xs font-bold tabular-nums">{i + 1}</span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
      )}

      <Toast {...toast} onClose={clear} />
    </div>
  )
}

const TIPOS = ['Automóvil', 'Camioneta', 'Pickup']
const PASOS = [
  'La solicitud llega a Asignaciones.',
  'El administrador le asigna un vehículo disponible de la ciudad, o de otra ciudad con traslado.',
  'Se llena el acta de entrega y el cliente la firma desde su celular.',
]
